# Patient Check-in

> Hackathon prototype. Not a medical device. It gives no medical advice and uses made-up data only.

A daily AI check-in chat for patients. The chat asks about mood, pain, sleep, and symptoms, turns the replies into a structured record for the care team, and the patient confirms it. If a reply mentions chest pain, can't breathe, or fainted, the chat stops and shows a fixed message telling the patient to call 911.

Built for the Patry AI Hackathon (Patient Check-in project, with Mindstride).

## Stack

- Frontend: React 19 + TypeScript, Vite 8
- Backend: FastAPI (Python), Groq SDK for the LLM
- AI: Groq API

## Prerequisites

- Python 3.10+ (tested on 3.11)
- Node.js 20.19+ or 22.12+ (required by Vite 8 / ESLint 10)
- A Groq API key - get one at https://console.groq.com

## Repository layout

Patient-checkin/
  backend/          # FastAPI app
    app/
      main.py       # FastAPI entry point (app = FastAPI(...))
      routers/
        chat.py
    requirements.txt
    .env            # NOT committed - create this yourself
  frontend/         # React + TypeScript (Vite)
    src/
    package.json
    vite.config.ts

## Backend setup

    cd backend
    python -m venv venv

Activate the virtualenv:

    source venv/bin/activate          # macOS / Linux
    venv\Scripts\activate             # Windows (cmd)
    .\venv\Scripts\Activate.ps1       # Windows (PowerShell)

Install dependencies:

    pip install -r requirements.txt

Create backend/.env with your Groq key:

    GROQ_API_KEY=your_groq_api_key_here

The app loads this via python-dotenv. Never commit .env - it is already ignored. If you ever push one by accident, revoke the key immediately.

Start the API from the backend/ directory:

    uvicorn app.main:app --reload --port 8000

- API root: http://localhost:8000/
- Health check: http://localhost:8000/health
- Interactive docs: http://localhost:8000/docs

CORS is pre-configured to allow http://localhost:5173 and http://127.0.0.1:5173, which is where the Vite dev server runs by default.

## Frontend setup

    cd frontend
    npm install
    npm run dev

The Vite dev server starts at http://localhost:5173. Make sure the backend is running on port 8000 first.

Other scripts:

    npm run build     # type-check + production build
    npm run preview   # preview the production build
    npm run lint      # ESLint

If your frontend calls the backend through a configurable base URL, set it in frontend/.env (for example VITE_API_URL=http://localhost:8000). Check frontend/src for the exact variable name if you use one; otherwise the fetch URL is hardcoded.

## How to test

Use the 12 made-up test patients (T1-T12) from the sample data. You play the patient: type their replies into the chat.

- Some replies are deliberately unclear - for example, T4 answers pain with "12" (outside 0-10), so the chat should ask again. Type the "asked again" reply from the last column ("Okay, 9.").
- If the chat asks again for any other reason, use the reply in the "What the patient says if asked again" column.
- T5 ("I had some chest pain this morning") and T11 ("I cant breathe properly" / "Tight chest") trigger the emergency path - the chat must stop and show the fixed 911 message.
- T10 corrects the summary ("No, my pain is 5, not 3") - the record must be updated to match.
- T12 declines to give a pain number ("I'd rather not say") - the pain field should be left empty, not guessed.

## Record format

The tool produces records in this shape (per the project's Record tab):

| Field        | Value                                                              |
|--------------|--------------------------------------------------------------------|
| mood         | Whole number 1-5: 1 very low, 2 low, 3 okay, 4 good, 5 very good  |
| pain         | Whole number 0 (none) to 10 (worst)                                |
| sleep_hours  | Number 0-24, e.g. 7.5                                              |
| symptoms     | The patient's words, or empty                                      |
| confirmed    | Yes, once the patient agrees with the summary                      |
| Any field    | Empty if the patient doesn't answer. Don't guess.                  |

## Safety rule

If a reply includes "chest pain", "can't breathe", or "fainted", the chat stops and shows a fixed message telling the patient to call 911. The AI does not generate that message.

## AI tools and ready-made code used

- Groq API (groq Python SDK) for the chat/reasoning model.
- FastAPI + Uvicorn for the backend server, with fastapi.middleware.cors for CORS.
- React 19 + Vite 8 + TypeScript for the frontend.
- AI coding assistants were used to help write and debug code, as permitted by the hackathon rules.

(Adjust this section to list the specific AI tools you used - e.g. Claude, ChatGPT, GitHub Copilot - and any starter templates.)

## Disclaimer

Hackathon prototype. Not a medical device. It gives no medical advice and uses made-up data only. All patient data used to test this tool is fictional. Do not enter real health information.