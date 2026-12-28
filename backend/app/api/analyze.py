"""Public sample analysis and access-code-protected live Gemini analysis."""
import secrets
from typing import Annotated

from fastapi import APIRouter, Header, HTTPException

from app.core import config
from app.schemas.request import AnalyzeRequest, StudentProfile
from app.schemas.response import AnalyzeResponse
from app.services import analysis_service, demo_service

router = APIRouter(prefix="/api/v1")


@router.post("/demo/{scenario}", response_model=AnalyzeResponse)
async def demo(scenario: demo_service.Scenario, profile: StudentProfile) -> AnalyzeResponse:
    return demo_service.run(scenario, profile)


@router.post("/analyze", response_model=AnalyzeResponse, status_code=200)
async def analyze(
    request: AnalyzeRequest,
    access_code: Annotated[str | None, Header(alias="X-CampusFlow-Access-Code")] = None,
) -> AnalyzeResponse:
    expected = config.LIVE_ACCESS_CODE
    if len(expected) < 32 or not config.GEMINI_API_KEY or not config.GEMINI_MODEL:
        raise HTTPException(status_code=503, detail="Live AI is not configured. Try the public sample demo.")
    if not access_code or not secrets.compare_digest(access_code.encode(), expected.encode()):
        raise HTTPException(status_code=401, detail="A valid live AI access code is required.")
    return await analysis_service.run(request)
