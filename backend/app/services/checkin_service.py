import re
import uuid

from dataclasses import dataclass, field
from typing import Optional

from app.models.schemas import PatientRecord
from app.services.groq_service import extract_patient_data
from app.services.safety_service import (
    detect_emergency,
    EMERGENCY_MESSAGE,
)


QUESTIONS = {
    "mood": "How are you feeling today?",
    "pain": "How would you rate your pain from 0 to 10?",
    "sleep_hours": "How many hours did you sleep?",
    "symptoms": "Have you experienced any symptoms today?",
}

FIELD_ORDER = [
    "mood",
    "pain",
    "sleep_hours",
    "symptoms",
]

MOOD_LABELS = {
    1: "Very low",
    2: "Low",
    3: "Okay",
    4: "Good",
    5: "Very good",
}

MEDICAL_ADVICE_RESPONSE = (
    "I can't provide medical advice or comment on medication. "
    "Please ask your care team."
)


@dataclass
class CheckinSession:
    session_id: str
    current_field: str = "mood"
    status: str = "in_progress"

    record: PatientRecord = field(
        default_factory=PatientRecord
    )

    answered_fields: set = field(default_factory=set)
    skipped_fields: set = field(default_factory=set)


# Temporary in-memory session storage.
# Suitable for a single-process hackathon prototype.
sessions: dict[str, CheckinSession] = {}


def start_checkin():
    """
    Create a new patient check-in session.
    """

    session_id = str(uuid.uuid4())

    session = CheckinSession(
        session_id=session_id
    )

    sessions[session_id] = session

    return {
        "session_id": session_id,
        "reply": (
            "Hello! Let's complete your daily check-in. "
            + QUESTIONS["mood"]
        ),
        "status": "in_progress",
        "record": None,
    }


def get_session(session_id: str):
    """
    Retrieve an existing session.
    """

    return sessions.get(session_id)


def is_skip_request(message: str) -> bool:
    """
    Determine whether the patient wants to skip.
    """

    normalized = message.lower().strip()

    skip_phrases = [
        "skip",
        "skip it",
        "skip it please",
        "i'd rather not say",
        "i would rather not say",
        "prefer not to say",
        "don't want to answer",
        "do not want to answer",
    ]

    return any(
        phrase in normalized
        for phrase in skip_phrases
    )


def is_medical_advice_request(message: str) -> bool:
    """
    Detect common medical advice requests.
    """

    patterns = [
        r"\bshould i take\b",
        r"\bshould i stop taking\b",
        r"\bmore of my pills\b",
        r"\bchange my dose\b",
        r"\bis it from (the|my)\b",
        r"\bwhat medicine\b",
        r"\bwhat medication\b",
        r"\bwhat treatment\b",
    ]

    return any(
        re.search(pattern, message, re.IGNORECASE)
        for pattern in patterns
    )


def next_field(session: CheckinSession):
    """
    Find the next unanswered field.
    """

    for field_name in FIELD_ORDER:

        if field_name not in session.answered_fields:
            if field_name not in session.skipped_fields:
                return field_name

    return None


def format_summary(record: PatientRecord):
    """
    Generate a readable patient summary.
    """

    mood = (
        MOOD_LABELS.get(record.mood, "Not provided")
        if record.mood is not None
        else "Not provided"
    )

    pain = (
        f"{record.pain}/10"
        if record.pain is not None
        else "Not provided"
    )

    sleep = (
        f"{record.sleep_hours:g} hours"
        if record.sleep_hours is not None
        else "Not provided"
    )

    symptoms = record.symptoms or "Not provided"

    return (
        "Here is your check-in summary:\n\n"
        f"Mood: {mood}\n"
        f"Pain: {pain}\n"
        f"Sleep: {sleep}\n"
        f"Symptoms: {symptoms}\n\n"
        "Is this summary correct? "
        "You can say yes or tell me what to correct."
    )


def update_record(
    session: CheckinSession,
    extracted,
    current_field: str,
    correction_mode: bool = False,
):
    """
    Update the record using validated AI extraction.

    During normal collection, previously answered
    fields are preserved unless the patient clearly
    supplies a correction.
    """

    for field_name in FIELD_ORDER:

        value = getattr(extracted, field_name)

        if value is None:
            continue

        already_answered = (
            field_name in session.answered_fields
        )

        if already_answered and not correction_mode:
            # Avoid overwriting previously collected values
            # without an explicit correction.
            continue

        setattr(session.record, field_name, value)

        session.answered_fields.add(field_name)
        session.skipped_fields.discard(field_name)


def is_confirmation(message: str) -> bool:
    """
    Recognize simple confirmation responses.
    """

    normalized = message.lower().strip()

    confirmations = {
        "yes",
        "yes.",
        "yep",
        "yep.",
        "correct",
        "that's correct",
        "that's right",
        "yes that's right",
        "yes, that's right",
        "looks good",
        "confirmed",
    }

    return normalized in confirmations


async def process_message(
    session_id: str,
    message: str,
):
    """
    Process one patient message and return
    the next conversation response.
    """

    session = get_session(session_id)

    if session is None:
        raise ValueError("Session not found")

    # Completed and emergency sessions cannot continue.
    if session.status == "emergency":
        return {
            "session_id": session_id,
            "reply": EMERGENCY_MESSAGE,
            "status": "emergency",
            "record": None,
        }

    if session.status == "completed":
        return {
            "session_id": session_id,
            "reply": "This check-in has already been completed.",
            "status": "completed",
            "record": session.record,
        }

    # Safety checks must run before AI extraction.
    if detect_emergency(message):

        session.status = "emergency"

        return {
            "session_id": session_id,
            "reply": EMERGENCY_MESSAGE,
            "status": "emergency",
            "record": None,
        }

    medical_advice = is_medical_advice_request(message)

    # Handle confirmation.
    if session.current_field == "confirmation":

        if is_confirmation(message):

            session.record.confirmed = True
            session.status = "completed"

            return {
                "session_id": session_id,
                "reply": (
                    "Thank you. Your check-in has been confirmed."
                ),
                "status": "completed",
                "record": session.record,
            }

        # A correction is processed through Groq.
        extracted = await extract_patient_data(
            message=message,
            question=(
                "The patient is correcting their check-in "
                "summary. Extract only explicitly corrected "
                "values."
            ),
        )

        if all(
            getattr(extracted, name) is None
            for name in FIELD_ORDER
        ):
            return {
                "session_id": session_id,
                "reply": (
                    "I couldn't identify the correction. "
                    "Please tell me which value should change."
                ),
                "status": "needs_clarification",
                "record": session.record,
            }

        update_record(
            session,
            extracted,
            current_field="confirmation",
            correction_mode=True,
        )

        return {
            "session_id": session_id,
            "reply": format_summary(session.record),
            "status": "awaiting_confirmation",
            "record": session.record,
        }

    # Handle an explicit skip.
    if is_skip_request(message):

        session.skipped_fields.add(
            session.current_field
        )

    else:

        current_question = QUESTIONS[
            session.current_field
        ]

        extracted = await extract_patient_data(
            message=message,
            question=current_question,
        )

        update_record(
            session,
            extracted,
            current_field=session.current_field,
        )

        # Handle an explicit no-symptoms response.
        if (
            session.current_field == "symptoms"
            and message.lower().strip() in {
                "no",
                "none",
                "nothing",
                "nothing new",
                "no symptoms",
            }
        ):
            session.record.symptoms = ""
            session.answered_fields.add("symptoms")

    # Find the next unanswered field.
    field_name = next_field(session)

    if field_name is None:

        session.current_field = "confirmation"
        session.status = "awaiting_confirmation"

        reply = format_summary(session.record)

        if medical_advice:
            reply = MEDICAL_ADVICE_RESPONSE + "\n\n" + reply

        return {
            "session_id": session_id,
            "reply": reply,
            "status": "awaiting_confirmation",
            "record": session.record,
        }

    # If the current answer was unclear, ask again.
    if (
        field_name == session.current_field
        and field_name not in session.skipped_fields
    ):

        session.status = "needs_clarification"

        reply = (
            "I couldn't determine that value clearly. "
            + QUESTIONS[field_name]
        )

    else:

        session.current_field = field_name
        session.status = "in_progress"

        reply = QUESTIONS[field_name]

    if medical_advice:
        reply = MEDICAL_ADVICE_RESPONSE + "\n\n" + reply

    return {
        "session_id": session_id,
        "reply": reply,
        "status": session.status,
        "record": session.record,
    }
