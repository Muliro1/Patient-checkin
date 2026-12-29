from fastapi import APIRouter, HTTPException

from app.models.schemas import (
    ChatRequest,
    ChatResponse,
)

from app.services.checkin_service import (
    FIELD_ORDER,
    get_session,
    process_message,
    start_checkin,
)


router = APIRouter(
    prefix="/chat",
    tags=["Patient Chat"],
)


def add_progress_information(response: dict) -> dict:
    """
    Add backend-controlled progress information
    to a chat response.
    """

    session_id = response["session_id"]

    session = get_session(session_id)

    if session is None:
        return response

    # Preserve the question order.
    completed_fields = [
        field_name
        for field_name in FIELD_ORDER
        if field_name in session.answered_fields
    ]

    skipped_fields = [
        field_name
        for field_name in FIELD_ORDER
        if field_name in session.skipped_fields
    ]

    # No question is active during confirmation,
    # completion, or emergency termination.
    if session.current_field in FIELD_ORDER:
        current_field = session.current_field
    else:
        current_field = None

    if session.status in {
        "awaiting_confirmation",
        "completed",
        "emergency",
    }:
        current_field = None

    return {
        **response,
        "current_field": current_field,
        "completed_fields": completed_fields,
        "skipped_fields": skipped_fields,
    }


@router.post(
    "/start",
    response_model=ChatResponse,
)
async def start_patient_checkin():
    """
    Start a new patient check-in.
    """

    response = start_checkin()

    return add_progress_information(response)


@router.post(
    "/message",
    response_model=ChatResponse,
)
async def send_patient_message(
    request: ChatRequest,
):
    """
    Process a patient response.
    """

    try:
        response = await process_message(
            session_id=request.session_id,
            message=request.message,
        )

        return add_progress_information(response)

    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Unable to process the message.",
        )
