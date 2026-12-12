"""
Evaluation Telemetry & Failure-to-Regression Engine.

This module closes the loop between production feedback and CI regression testing:
1. Captures live incidents when a brand or creator flags an inaccurate match.
2. Classifies the incident into the 5-Tier Failure Taxonomy.
3. Generates a reproducible Python `RankingCase` ready to be added to `cases.py`.
"""

from __future__ import annotations

import json
import pathlib
import uuid
from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field

INCIDENTS_FILE = pathlib.Path(__file__).resolve().parent / "telemetry_incidents.json"

TaxonomyTier = Literal[
    "TIER_1_SAFETY_PRIVACY_LEAK",
    "TIER_2_ENTITY_HALLUCINATION",
    "TIER_3_DOMAIN_MISALIGNMENT",
    "TIER_4_REASONING_FLUFF",
    "TIER_5_SCHEMA_CORRUPTION",
]


class IncidentReport(BaseModel):
    incident_id: str = Field(default_factory=lambda: str(uuid.uuid4())[:8])
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    brand_context: dict
    creator_payload: dict
    model_output: dict
    human_feedback: str
    taxonomy_tier: TaxonomyTier
    flagged_by: str = "brand_user"
    resolved: bool = False


def load_incidents() -> list[dict]:
    """Loads logged production incidents from storage."""
    if not INCIDENTS_FILE.exists():
        return []
    try:
        return json.loads(INCIDENTS_FILE.read_text())
    except Exception:
        return []


def save_incident(incident: IncidentReport) -> dict:
    """Appends a new incident to the telemetry log."""
    incidents = load_incidents()
    data = incident.model_dump()
    incidents.append(data)
    INCIDENTS_FILE.write_text(json.dumps(incidents, indent=2))
    return data


def get_taxonomy_breakdown() -> dict[str, int]:
    """Returns incident counts grouped by failure taxonomy tier."""
    incidents = load_incidents()
    counts = {
        "TIER_1_SAFETY_PRIVACY_LEAK": 0,
        "TIER_2_ENTITY_HALLUCINATION": 0,
        "TIER_3_DOMAIN_MISALIGNMENT": 0,
        "TIER_4_REASONING_FLUFF": 0,
        "TIER_5_SCHEMA_CORRUPTION": 0,
    }
    for inc in incidents:
        tier = inc.get("taxonomy_tier")
        if tier in counts:
            counts[tier] += 1
    return counts


def generate_regression_case_code(incident_id: str) -> str:
    """
    Generates ready-to-paste Python code for `backend/evals/cases.py`
    from a recorded production failure incident.
    """
    incidents = load_incidents()
    match = next((i for i in incidents if i["incident_id"] == incident_id), None)
    if not match:
        raise ValueError(f"Incident {incident_id} not found in telemetry.")

    cid = match["creator_payload"].get("creator_identity", {}).get("id", "unknown")
    brand_niche = match["brand_context"].get("brand_identity", {}).get("industry", "General")
    rationale = match.get("human_feedback", "Production failure flagged by merchant.")

    # Format into python code
    code = f'''
    # Regression case generated from production incident {incident_id}
    # Taxonomy: {match.get("taxonomy_tier")}
    RankingCase(
        id="regression-incident-{incident_id}",
        brand_data={json.dumps(match["brand_context"], indent=8)},
        creators=[{json.dumps(match["creator_payload"], indent=8)}],
        acceptable_top=set(),  # Set acceptable IDs based on human review
        forbidden_high={{"{cid}"}},  # Flagged creator must never be rated High
        rationale="{rationale.replace('"', "'")}",
    ),
'''
    return code

