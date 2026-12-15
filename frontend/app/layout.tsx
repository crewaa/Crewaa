import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { GoogleOAuthProvider } from "@react-oauth/google"
import { ToastProvider } from "@/components/ui/toast"


// Gen-Z Studio typography: Plus Jakarta Sans for crisp UI copy, Bricolage Grotesque for expressive display headlines.
const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  referrer: "no-referrer",
  // Template so every page can set its own title without repeating the brand.
  title: {
    default: "Crewaa — brands, businesses and creators. One crew.",
    template: "%s · Crewaa",
  },
  description:
    "Crewaa brings brands, businesses and creators together: creator collaborations with an Authenticity Score, managed business growth, AI influencers, an AI marketing suite, and a crew of editors and writers for creators.",
  metadataBase: new URL("https://crewaa.in"),
  openGraph: {
    title: "Crewaa — brands, businesses and creators. One crew.",
    description:
      "Creator collaborations, business growth, AI influencers and a crew for creators — built for India.",
    url: "https://crewaa.in",
    siteName: "Crewaa",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Crewaa",
    description:
      "Creator collaborations, business growth, AI influencers and a crew for creators — built for India.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // `dark` is pinned here rather than chosen at runtime. globals.css defines
    // the Tailwind variant as `&:is(.dark *)` and `:root` sets a white
    // `--background`, so without this class the ~48 `dark:` utilities across
    // the dashboard silently do not apply — which is exactly what anyone whose
    // OS was set to light used to get: light component internals inside a
    // hardcoded dark shell. Crewaa is dark-only, so the class is a constant,
    // not a preference. `suppressHydrationWarning` is no longer needed for the
    // theme (nothing mutates the class now) but is kept for browser extensions
    // that inject attributes into <html>.
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${plusJakartaSans.variable} ${bricolageGrotesque.variable} ${geistMono.variable} font-sans antialiased`}
      >
         <GoogleOAuthProvider
          clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}
        >
        <ToastProvider>{children}</ToastProvider>
        </GoogleOAuthProvider>
      </body>
    </html>
  );
}
