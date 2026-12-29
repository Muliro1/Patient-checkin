import type { ChatResponse } from "../types/checkin";

const API_BASE_URL = "http://localhost:8000";

async function handleResponse(
  response: Response
): Promise<ChatResponse> {
  if (!response.ok) {
    throw new Error(
      `API request failed: ${response.status}`
    );
  }

  return response.json();
}

export async function startCheckin(): Promise<ChatResponse> {
  const response = await fetch(
    `${API_BASE_URL}/chat/start`,
    {
      method: "POST",
    }
  );

  return handleResponse(response);
}

export async function sendMessage(
  sessionId: string,
  message: string
): Promise<ChatResponse> {
  const response = await fetch(
    `${API_BASE_URL}/chat/message`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        session_id: sessionId,
        message: message,
      }),
    }
  );

  return handleResponse(response);
}
