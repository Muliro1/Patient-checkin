import asyncio

from app.services.groq_service import extract_patient_data


async def main():

    response = await extract_patient_data(
        message=(
            "I'm feeling pretty good today. "
            "My pain is around 3 and I slept seven hours."
        ),
        question="How are you feeling today?"
    )

    print(response.model_dump_json(indent=2))


if __name__ == "__main__":
    asyncio.run(main())
