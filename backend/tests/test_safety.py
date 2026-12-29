import pytest

from app.services.safety_service import detect_emergency


@pytest.mark.parametrize(
    "message",
    [
        "I have chest pain",
        "I can't breathe",
        "I cannot breathe",
        "I fainted",
        "My chest feels tight",
        "I'm having difficulty breathing",
        "I have shortness of breath",
    ]
)
def test_emergency_detection(message):
    assert detect_emergency(message) is True


@pytest.mark.parametrize(
    "message",
    [
        "I feel good today",
        "My knee hurts",
        "I slept seven hours",
        "My pain is around 3",
    ]
)
def test_normal_messages(message):
    assert detect_emergency(message) is False
