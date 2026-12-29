import os
import json

from dotenv import load_dotenv
from groq import AsyncGroq
from pydantic import BaseModel, Field, ConfigDict, ValidationError

load_dotenv()

client = AsyncGroq(
    api_key=os.environ["GROQ_API_KEY"]
)

MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")


class ExtractedPatientData(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    mood: int | None = Field(default=None, ge=1, le=5)
    pain: int | None = Field(default=None, ge=0, le=10)
    sleep_hours: float | None = Field(
        default=None, ge=0, le=24
    )
    symptoms: str | None = None


SYSTEM_PROMPT = """
You extract information from fictional patient check-in responses.

Extract these fields:
- mood: integer from 1 to 5
  1 = very low
  2 = low
  3 = okay
  4 = good
  5 = very good
- pain: integer from 0 to 10
- sleep_hours: number from 0 to 24
- symptoms: patient's own words

Rules:
1. Never invent missing information.
2. Return null when a value is unknown or unclear.
3. Do not guess numeric pain scores from vague descriptions.
4. Interpret natural-language numbers when unambiguous.
5. Use the patient's latest correction.
6. Extract multiple fields if provided in one message.
7. Preserve the patient's symptom wording.
8. Never diagnose or recommend treatment.
9. Return only JSON matching the supplied schema.
"""


async def extract_patient_data(
    message: str,
    question: str
) -> ExtractedPatientData:
    """
    Extract structured patient information using Groq.

    The caller must perform emergency detection before
    invoking this function.
    """

    response = await client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": SYSTEM_PROMPT
            },
            {
                "role": "user",
                "content": (
                    f"Current question: {question}\n"
                    f"Patient response: {message}"
                )
            }
        ],
        response_format={
            "type": "json_schema",
            "json_schema": {
                "name": "patient_extraction",
                "strict": True,
                "schema": {
                    "type": "object",
                    "properties": {
                        "mood": {
                            "type": ["integer", "null"]
                        },
                        "pain": {
                            "type": ["integer", "null"]
                        },
                        "sleep_hours": {
                            "type": ["number", "null"]
                        },
                        "symptoms": {
                            "type": ["string", "null"]
                        }
                    },
                    "required": [
                        "mood",
                        "pain",
                        "sleep_hours",
                        "symptoms"
                    ],
                    "additionalProperties": False
                }
            }
        },
        temperature=0
    )

    content = response.choices[0].message.content

    if not content:
        raise ValueError("Groq returned an empty response")

    try:
        data = json.loads(content)
        return ExtractedPatientData.model_validate(data)

    except (json.JSONDecodeError, ValidationError) as exc:
        raise ValueError(
            "Groq returned invalid patient data"
        ) from exc
