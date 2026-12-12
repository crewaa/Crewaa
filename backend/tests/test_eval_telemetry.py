"""
Tests for AI evaluation telemetry, incident capture, and failure-to-regression flow.
"""

import pytest
from evals.telemetry import (
    IncidentReport,
    generate_regression_case_code,
    get_taxonomy_breakdown,
    load_incidents,
    save_incident,
)


def test_save_and_load_incident():
    report = IncidentReport(
        brand_context={"brand_name": "Test Brand", "industry": "Fashion"},
        creator_payload={"creator_identity": {"id": "c-101", "name": "Model Priya"}},
        model_output={"fit_level": "High", "score_reasoning": "Good fashion model"},
        human_feedback="Model does commercial glamour, not indie sustainable fashion",
        taxonomy_tier="TIER_3_DOMAIN_MISALIGNMENT",
        flagged_by="qa_tester",
    )
    saved = save_incident(report)
    assert saved["incident_id"] == report.incident_id
    assert saved["taxonomy_tier"] == "TIER_3_DOMAIN_MISALIGNMENT"

    incidents = load_incidents()
    match = next((i for i in incidents if i["incident_id"] == report.incident_id), None)
    assert match is not None
    assert match["human_feedback"] == report.human_feedback


def test_taxonomy_breakdown():
    breakdown = get_taxonomy_breakdown()
    assert isinstance(breakdown, dict)
    assert "TIER_1_SAFETY_PRIVACY_LEAK" in breakdown
    assert "TIER_3_DOMAIN_MISALIGNMENT" in breakdown
    assert breakdown["TIER_3_DOMAIN_MISALIGNMENT"] >= 1


def test_generate_regression_case_code():
    incidents = load_incidents()
    assert len(incidents) > 0
    target_id = incidents[0]["incident_id"]

    code = generate_regression_case_code(target_id)
    assert f"regression-incident-{target_id}" in code
    assert "RankingCase(" in code
    assert "forbidden_high=" in code
    assert "rationale=" in code

