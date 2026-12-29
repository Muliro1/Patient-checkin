import pytest
from pydantic import ValidationError

from app.models.schemas import PatientRecord


def test_valid_patient_record():
    record = PatientRecord(
        mood=4,
        pain=3,
        sleep_hours=7.5,
        symptoms="Knee stiffness",
        confirmed=True
    )

    assert record.mood == 4
    assert record.pain == 3
    assert record.sleep_hours == 7.5
    assert record.confirmed is True


def test_invalid_pain():
    with pytest.raises(ValidationError):
        PatientRecord(pain=12)


def test_invalid_mood():
    with pytest.raises(ValidationError):
        PatientRecord(mood=7)


def test_invalid_sleep():
    with pytest.raises(ValidationError):
        PatientRecord(sleep_hours=30)


def test_missing_values():
    record = PatientRecord()

    assert record.mood is None
    assert record.pain is None
    assert record.sleep_hours is None
    assert record.symptoms is None
    assert record.confirmed is False

