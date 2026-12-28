"""Prewritten extraction fixtures for the public demo; no Gemini calls."""
from typing import Literal

from app.schemas.ai_output import (
    AffectedGroups, AIExtractionResult, DeadlineItem, RequiredActionItem, PriorityEnum,
)
from app.schemas.request import StudentProfile
from app.schemas.response import AnalyzeResponse
from app.services import checklist_service, relevance_service

Scenario = Literal["certification", "lab-records", "placement"]


def run(scenario: Scenario, profile: StudentProfile) -> AnalyzeResponse:
    if scenario == "certification":
        extraction = AIExtractionResult(
            summary="Second-year CSE AI students must register for the AI certification examination.",
            what_changed="Mandatory registration opens this week on the college portal.",
            affected_groups=AffectedGroups(departments=["CSE"], specializations=["AI"], years=[2], sections=["all"]),
            deadlines=[DeadlineItem(label="Registration deadline", date=None, original_date_text="September 30", description="Late registrations will not be accepted.")],
            required_actions=[RequiredActionItem(action="Register for the AI certification examination on the college portal", by=None, original_by_text="September 30", details="Mandatory for affected students.")],
            priority=PriorityEnum.HIGH, priority_reason="Mandatory registration with a strict deadline.",
        )
    elif scenario == "lab-records":
        extraction = AIExtractionResult(
            summary="First-year ECE students must submit laboratory records.",
            what_changed="Records are due at the department office this week.",
            affected_groups=AffectedGroups(departments=["ECE"], specializations=["all"], years=[1], sections=["all"]),
            deadlines=[DeadlineItem(label="Lab records", date=None, original_date_text="end of this week", description="Late submission incurs a penalty.")],
            required_actions=[RequiredActionItem(action="Submit laboratory records to the department office", by=None, original_by_text="end of this week", details=None)],
            priority=PriorityEnum.HIGH, priority_reason="Mandatory submission with a penalty for lateness.",
        )
    else:
        extraction = AIExtractionResult(
            summary="Eligible students must register for the upcoming placement drive.",
            what_changed="Eligibility will be communicated separately; interested students should prepare documents.",
            affected_groups=AffectedGroups(departments=[], specializations=[], years=[], sections=[]),
            ambiguous_dimensions=["departments", "specializations", "years", "sections"],
            ambiguous_raw_text={dim: "eligible students" for dim in ("departments", "specializations", "years", "sections")},
            deadlines=[DeadlineItem(label="Placement registration", date=None, original_date_text="October 15", description="Eligibility is not yet confirmed.")],
            required_actions=[RequiredActionItem(action="Register for the placement drive", by=None, original_by_text="October 15", details="Only if eligible.")],
            priority=PriorityEnum.MEDIUM, priority_reason="Registration has a deadline, but eligibility requires review.",
        )
    relevance = relevance_service.compute(extraction, profile)
    return AnalyzeResponse(
        analysis=extraction, relevance=relevance,
        checklist=checklist_service.build(extraction, relevance.relevance_status),
    )
