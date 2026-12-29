from fastapi import APIRouter, HTTPException

from app.models.schemas import (
    ChatRequest,
    ChatResponse,
)

from app.services.checkin_service import (
    start_checkin,
    process_message,
)


router = APIRouter(
    prefix="/chat",
    tags=["Patient Chat"],
)


@router.post("/start", response_model=ChatResponse)
async def start_patient_checkin():
    """
    Start a new patient check-in.
    """

    return start_checkin()


@router.post("/message", response_model=ChatResponse)
async def send_patient_message(request: ChatRequest):
    """
    Process a patient response.
    """

    try:
        return await process_message(
            session_id=request.session_id,
            message=request.message,
        )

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
