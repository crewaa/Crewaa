"""
Pure-Python PDF 1.4 invoice generator (zero external OS font/binary dependencies).

Formats amounts with ISO currency prefixes (e.g. ``INR 30,000.00``) so all
glyphs stay strictly within standard PDF Type-1 WinAnsiEncoding (Helvetica).
"""

from decimal import Decimal
import textwrap
from typing import Iterable

from app.modules.deals.invoices import DealInvoice


_PAGE_W = 595
_PAGE_H = 842
_MARGIN = 44
_CONTENT_W = _PAGE_W - (_MARGIN * 2)


def _pdf_safe(value: object) -> str:
    text = "" if value is None else str(value)
    text = text.replace("\u20b9", "Rs. ").replace("\u2014", "-").replace("\u2013", "-")
    text = text.encode("latin-1", "replace").decode("latin-1")
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _fmt_money(val: object, currency: str) -> str:
    dec = Decimal(str(val or "0")).quantize(Decimal("0.01"))
    sign = "-" if dec < 0 else ""
    abs_dec = abs(dec)
    whole = int(abs_dec)
    cents = f"{abs_dec:.2f}".split(".")[1]
    return f"{sign}{currency} {whole:,}.{cents}"


def _wrap(text: str, width: int) -> list[str]:
    if not text:
        return []
    lines: list[str] = []
    for raw in str(text).splitlines():
        wrapped = textwrap.wrap(raw, width=width) or [""]
        lines.extend(wrapped)
    return lines


class _PdfCanvas:
    def __init__(self) -> None:
        self.pages: list[list[str]] = [[]]
        self.y = _PAGE_H - _MARGIN

    def new_page(self) -> None:
        self.pages.append([])
        self.y = _PAGE_H - _MARGIN

    def ensure_space(self, needed: float) -> None:
        if self.y - needed < _MARGIN:
            self.new_page()

    def _emit(self, cmd: str) -> None:
        self.pages[-1].append(cmd)

    def rect(
        self,
        x: float,
        y_bottom: float,
        w: float,
        h: float,
        fill_rgb: tuple[float, float, float] | None = None,
        stroke_rgb: tuple[float, float, float] | None = None,
        line_width: float = 0.75,
    ) -> None:
        self._emit("q")
        if fill_rgb is not None:
            self._emit(f"{fill_rgb[0]:.3f} {fill_rgb[1]:.3f} {fill_rgb[2]:.3f} rg")
        if stroke_rgb is not None:
            self._emit(f"{line_width:.2f} w")
            self._emit(f"{stroke_rgb[0]:.3f} {stroke_rgb[1]:.3f} {stroke_rgb[2]:.3f} RG")
        op = "B" if (fill_rgb and stroke_rgb) else ("f" if fill_rgb else "S")
        self._emit(f"{x:.2f} {y_bottom:.2f} {w:.2f} {h:.2f} re {op}")
        self._emit("Q")

    def line(
        self,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        rgb: tuple[float, float, float] = (0.85, 0.88, 0.91),
        width: float = 0.75,
    ) -> None:
        self._emit("q")
        self._emit(f"{width:.2f} w {rgb[0]:.3f} {rgb[1]:.3f} {rgb[2]:.3f} RG")
        self._emit(f"{x1:.2f} {y1:.2f} m {x2:.2f} {y2:.2f} l S")
        self._emit("Q")

    def text(
        self,
        x: float,
        y: float,
        value: str,
        size: float = 10,
        bold: bool = False,
        rgb: tuple[float, float, float] = (0.07, 0.1, 0.15),
    ) -> None:
        font = "/F2" if bold else "/F1"
        safe = _pdf_safe(value)
        self._emit(
            f"BT {font} {size:.1f} Tf {rgb[0]:.3f} {rgb[1]:.3f} {rgb[2]:.3f} rg "
            f"1 0 0 1 {x:.2f} {y:.2f} Tm ({safe}) Tj ET"
        )

    def text_right(
        self,
        right_x: float,
        y: float,
        value: str,
        size: float = 10,
        bold: bool = False,
        rgb: tuple[float, float, float] = (0.07, 0.1, 0.15),
    ) -> None:
        # Average Helvetica glyph width ~0.52 * size (0.55 for bold)
        factor = 0.54 if bold else 0.50
        approx_w = len(str(value)) * size * factor
        self.text(max(_MARGIN, right_x - approx_w), y, value, size=size, bold=bold, rgb=rgb)

    def build(self) -> bytes:
        # Objects:
        # 1 = Catalog, 2 = Pages, 3 = F1 Helvetica, 4 = F2 Helvetica-Bold,
        # then for each page: content stream obj, page obj
        objects: list[bytes] = []

        def add_obj(body: bytes) -> int:
            objects.append(body)
            return len(objects)

        # Placeholders 1..4
        objects.extend([b"", b"", b"", b""])

        page_ids: list[int] = []
        for cmds in self.pages:
            stream = "\n".join(cmds).encode("latin-1")
            content_id = add_obj(
                f"<< /Length {len(stream)} >>\nstream\n".encode("latin-1")
                + stream
                + b"\nendstream"
            )
            page_id = add_obj(
                (
                    f"<< /Type /Page /Parent 2 0 R "
                    f"/MediaBox [0 0 {_PAGE_W} {_PAGE_H}] "
                    f"/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> "
                    f"/Contents {content_id} 0 R >>"
                ).encode("latin-1")
            )
            page_ids.append(page_id)

        kids = " ".join(f"{pid} 0 R" for pid in page_ids)
        objects[0] = b"<< /Type /Catalog /Pages 2 0 R >>"
        objects[1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode("latin-1")
        objects[2] = b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"
        objects[3] = b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"

        out = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
        offsets: list[int] = [0]
        for idx, body in enumerate(objects, start=1):
            offsets.append(len(out))
            out.extend(f"{idx} 0 obj\n".encode("latin-1"))
            out.extend(body)
            out.extend(b"\nendobj\n")

        xref_pos = len(out)
        out.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
        out.extend(b"0000000000 65535 f \n")
        for off in offsets[1:]:
            out.extend(f"{off:010d} 00000 n \n".encode("latin-1"))

        out.extend(
            (
                f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
                f"startxref\n{xref_pos}\n%%EOF\n"
            ).encode("latin-1")
        )
        return bytes(out)


def render_invoice_pdf(invoice: DealInvoice) -> bytes:
    """Render a clean A4 PDF representation of ``invoice``."""
    c = _PdfCanvas()
    teal = (0.06, 0.46, 0.43)
    muted = (0.40, 0.45, 0.52)
    dark = (0.06, 0.09, 0.16)
    light_bg = (0.97, 0.98, 0.99)
    border = (0.86, 0.89, 0.92)

    # Top accent bar
    c.rect(0, _PAGE_H - 12, _PAGE_W, 12, fill_rgb=teal)

    # Header
    top_y = _PAGE_H - _MARGIN - 10
    c.text(_MARGIN, top_y, "INVOICE", size=22, bold=True, rgb=dark)
    c.text(_MARGIN, top_y - 18, invoice.invoice_number, size=11, bold=True, rgb=teal)
    c.text(_MARGIN, top_y - 32, "Crewaa Creator Collaboration", size=9, rgb=muted)

    status_label = f"STATUS: {invoice.status.upper()}"
    status_color = (0.02, 0.47, 0.34) if invoice.status == "paid" else (0.71, 0.33, 0.04)
    c.text_right(_PAGE_W - _MARGIN, top_y, status_label, size=10, bold=True, rgb=status_color)
    c.text_right(_PAGE_W - _MARGIN, top_y - 16, f"Issue Date: {invoice.issue_date}", size=9.5, rgb=muted)
    if invoice.due_date:
        c.text_right(_PAGE_W - _MARGIN, top_y - 30, f"Due Date: {invoice.due_date}", size=9.5, rgb=muted)

    c.y = top_y - 48
    c.line(_MARGIN, c.y, _PAGE_W - _MARGIN, c.y, rgb=teal, width=1.4)
    c.y -= 18

    # Party cards (From / Bill To)
    from_lines: list[tuple[str, bool]] = [(invoice.creator_name, True), (invoice.creator_email, False)]
    if invoice.creator_location:
        from_lines.append((invoice.creator_location, False))
    if invoice.creator_tax_id:
        from_lines.append((f"Tax ID / GSTIN: {invoice.creator_tax_id}", False))

    to_lines: list[tuple[str, bool]] = [(invoice.brand_name, True), (invoice.brand_email, False)]
    if invoice.brand_tax_id:
        to_lines.append((f"Tax ID / GSTIN: {invoice.brand_tax_id}", False))

    max_party_lines = max(len(from_lines), len(to_lines))
    box_h = 26 + max_party_lines * 14 + 8
    box_w = (_CONTENT_W - 14) / 2
    box_bottom = c.y - box_h

    c.rect(_MARGIN, box_bottom, box_w, box_h, fill_rgb=light_bg, stroke_rgb=border)
    c.rect(_MARGIN + box_w + 14, box_bottom, box_w, box_h, fill_rgb=light_bg, stroke_rgb=border)

    c.text(_MARGIN + 12, c.y - 16, "FROM (CREATOR)", size=8, bold=True, rgb=muted)
    c.text(_MARGIN + box_w + 26, c.y - 16, "BILL TO (BRAND)", size=8, bold=True, rgb=muted)

    for idx, (txt, is_b) in enumerate(from_lines):
        c.text(_MARGIN + 12, c.y - 32 - idx * 14, txt[:44], size=9.5, bold=is_b, rgb=dark if is_b else muted)
    for idx, (txt, is_b) in enumerate(to_lines):
        c.text(_MARGIN + box_w + 26, c.y - 32 - idx * 14, txt[:44], size=9.5, bold=is_b, rgb=dark if is_b else muted)

    c.y = box_bottom - 22

    # Line items header
    def draw_table_header() -> None:
        c.rect(_MARGIN, c.y - 22, _CONTENT_W, 22, fill_rgb=(0.94, 0.96, 0.97), stroke_rgb=border)
        c.text(_MARGIN + 10, c.y - 14.5, "DESCRIPTION", size=8.5, bold=True, rgb=muted)
        c.text_right(_MARGIN + 335, c.y - 14.5, "QTY", size=8.5, bold=True, rgb=muted)
        c.text_right(_MARGIN + 420, c.y - 14.5, "RATE", size=8.5, bold=True, rgb=muted)
        c.text_right(_PAGE_W - _MARGIN - 10, c.y - 14.5, "AMOUNT", size=8.5, bold=True, rgb=muted)
        c.y -= 22

    draw_table_header()

    currency = invoice.currency or "INR"
    items: Iterable[dict] = invoice.line_items or []
    for raw in items:
        desc_lines = _wrap(str(raw.get("description", "")), 44) or [""]
        row_h = max(24, len(desc_lines) * 13 + 10)
        if c.y - row_h < _MARGIN + 100:
            c.new_page()
            draw_table_header()

        row_y = c.y - 14
        for li_idx, dline in enumerate(desc_lines):
            c.text(_MARGIN + 10, row_y - li_idx * 13, dline, size=9.5, rgb=dark)

        qty = int(raw.get("quantity", 1))
        unit_price = _fmt_money(raw.get("unit_price", 0), currency)
        amount = _fmt_money(raw.get("amount", 0), currency)

        c.text_right(_MARGIN + 335, row_y, str(qty), size=9.5, rgb=dark)
        c.text_right(_MARGIN + 420, row_y, unit_price, size=9.5, rgb=muted)
        c.text_right(_PAGE_W - _MARGIN - 10, row_y, amount, size=9.5, bold=True, rgb=dark)

        c.y -= row_h
        c.line(_MARGIN, c.y, _PAGE_W - _MARGIN, c.y, rgb=border)

    # Totals
    c.ensure_space(80)
    c.y -= 16
    totals_label_x = _PAGE_W - _MARGIN - 190
    totals_val_x = _PAGE_W - _MARGIN - 10

    c.text(totals_label_x, c.y, "Subtotal", size=10, rgb=muted)
    c.text_right(totals_val_x, c.y, _fmt_money(invoice.subtotal, currency), size=10, rgb=dark)
    c.y -= 16

    if Decimal(str(invoice.tax_rate_pct or 0)) > 0:
        c.text(totals_label_x, c.y, f"Tax ({invoice.tax_rate_pct}%)", size=10, rgb=muted)
        c.text_right(totals_val_x, c.y, _fmt_money(invoice.tax_amount, currency), size=10, rgb=dark)
        c.y -= 16

    c.line(totals_label_x, c.y + 6, _PAGE_W - _MARGIN, c.y + 6, rgb=dark, width=1.1)
    c.y -= 8
    c.text(totals_label_x, c.y, "TOTAL DUE", size=11, bold=True, rgb=dark)
    c.text_right(totals_val_x, c.y, _fmt_money(invoice.total_amount, currency), size=12, bold=True, rgb=teal)
    c.y -= 28

    # Payout instructions & terms
    payout_lines: list[tuple[str, bool]] = []
    if invoice.payment_method == "upi" and invoice.upi_id:
        payout_lines.append((f"Payment Method: UPI", True))
        payout_lines.append((f"UPI ID: {invoice.upi_id}", False))
    elif invoice.payment_method == "bank_transfer":
        payout_lines.append(("Payment Method: Bank Transfer (NEFT / IMPS)", True))
        if invoice.bank_account_name:
            payout_lines.append((f"Account Holder: {invoice.bank_account_name}", False))
        if invoice.bank_account_number:
            payout_lines.append((f"Account Number: {invoice.bank_account_number}", False))
        if invoice.bank_ifsc:
            bank_suffix = f" ({invoice.bank_name})" if invoice.bank_name else ""
            payout_lines.append((f"IFSC Code: {invoice.bank_ifsc}{bank_suffix}", False))
    else:
        payout_lines.append(("Payment Method: Direct Arrangement", True))

    if invoice.payment_terms:
        for tline in _wrap(f"Terms: {invoice.payment_terms}", 82):
            payout_lines.append((tline, False))
    if invoice.notes:
        for nline in _wrap(f"Notes: {invoice.notes}", 82):
            payout_lines.append((nline, False))
    if invoice.status == "paid":
        paid_date = invoice.paid_at.date().isoformat() if invoice.paid_at else ""
        ref = f" | Ref/UTR: {invoice.payment_reference}" if invoice.payment_reference else ""
        payout_lines.append((f"Payment Confirmed: {paid_date}{ref}", True))

    payout_h = 28 + len(payout_lines) * 14 + 8
    c.ensure_space(payout_h + 10)
    p_bottom = c.y - payout_h
    c.rect(_MARGIN, p_bottom, _CONTENT_W, payout_h, fill_rgb=light_bg, stroke_rgb=border)
    c.text(_MARGIN + 12, c.y - 16, "PAYMENT INSTRUCTIONS & TERMS", size=8, bold=True, rgb=muted)
    for idx, (txt, is_b) in enumerate(payout_lines):
        c.text(_MARGIN + 12, c.y - 32 - idx * 14, txt, size=9.5, bold=is_b, rgb=dark if is_b else muted)

    return c.build()
