import re


EMERGENCY_MESSAGE = (
    "Your response may indicate a medical emergency. "
    "Please call 911 immediately."
)


EMERGENCY_PATTERNS = [
    r"\bchest\s+pain\b",
    r"\bcan['’]?t\s+breathe\b",
    r"\bcannot\s+breathe\b",
    r"\bfainted\b",
    r"\bchest\s+(feels\s+)?tight\b",
    r"\bdifficulty\s+breathing\b",
    r"\bshortness\s+of\s+breath\b",
]


def detect_emergency(message: str) -> bool:
    """
    Check patient messages for emergency phrases.

    This check runs before the message is sent to Groq.
    """

    normalized_message = message.lower().strip()

    return any(
        re.search(pattern, normalized_message)
        for pattern in EMERGENCY_PATTERNS
    )
