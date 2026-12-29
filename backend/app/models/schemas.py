from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


CheckinField = Literal[
    "mood",
    "pain",
    "sleep_hours",
    "symptoms",
]


class PatientRecord(BaseModel):
    """
    Structured patient check-in record.
    """

    model_config = ConfigDict(extra="forbid")

    mood: Optional[int] = Field(
        default=None,
        ge=1,
        le=5,
        description="Mood score from 1 to 5",
    )

    pain: Optional[int] = Field(
        default=None,
        ge=0,
        le=10,
        description="Pain score from 0 to 10",
    )

    sleep_hours: Optional[float] = Field(
        default=None,
        ge=0,
        le=24,
        description="Hours of sleep",
    )

    symptoms: Optional[str] = Field(
        default=None,
        description="Patient-reported symptoms",
    )

    confirmed: bool = False


class ChatRequest(BaseModel):
    """
    Incoming patient message.
    """

    session_id: str
    message: str


class ChatResponse(BaseModel):
    """
    Response returned to the React frontend.
    """

    session_id: str

    reply: str

    status: Literal[
        "in_progress",
        "needs_clarification",
        "awaiting_confirmation",
        "completed",
        "emergency",
    ]

    record: Optional[PatientRecord] = None

    current_field: Optional[CheckinField] = None

    completed_fields: list[CheckinField] = Field(
        default_factory=list
    )

    skipped_fields: list[CheckinField] = Field(
        default_factory=list
    )
