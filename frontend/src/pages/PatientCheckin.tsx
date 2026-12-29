import { useRef, useState } from "react";

import ChatWindow from "../components/ChatWindow";
import ChatInput from "../components/ChatInput";
import CheckinSummary from "../components/CheckinSummary";

import {
  startCheckin,
  sendMessage,
} from "../services/api";

import type {
  ChatMessage,
  ChatResponse,
  PatientRecord,
  CheckinStatus,
} from "../types/checkin";

export default function PatientCheckin() {
  // Session information
  const [sessionId, setSessionId] = useState<string | null>(
    null
  );

  // Conversation messages
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Current check-in status
  const [status, setStatus] = useState<
    CheckinStatus | "not_started"
  >("not_started");

  // Patient record returned by FastAPI
  const [record, setRecord] = useState<PatientRecord | null>(
    null
  );

  // UI states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Prevent duplicate requests
  const requestInProgress = useRef(false);

  // Reference to the summary section
  const summaryRef = useRef<HTMLDivElement>(null);

  // --------------------------------------------------
  // Add a message to the conversation
  // --------------------------------------------------

  function addMessage(
    role: "assistant" | "patient",
    content: string
  ) {
    const newMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role,
      content,
    };

    setMessages((previous) => [
      ...previous,
      newMessage,
    ]);

    return newMessage.id;
  }

  // --------------------------------------------------
  // Update frontend state from FastAPI response
  // --------------------------------------------------

  function updateFromResponse(response: ChatResponse) {
    setSessionId(response.session_id);
    setStatus(response.status);
    setRecord(response.record);

    addMessage("assistant", response.reply);
  }

  // --------------------------------------------------
  // Start a new check-in
  // --------------------------------------------------

  async function handleStart() {
    if (requestInProgress.current) {
      return;
    }

    requestInProgress.current = true;

    setLoading(true);
    setError(null);

    try {
      const response = await startCheckin();

      // Reset the previous session only after
      // the new session has started successfully.
      setMessages([]);
      setRecord(null);

      updateFromResponse(response);
    } catch (err) {
      console.error("Failed to start check-in:", err);

      setError(
        "Unable to start the check-in. Please try again."
      );
    } finally {
      requestInProgress.current = false;
      setLoading(false);
    }
  }

  // --------------------------------------------------
  // Send a patient message
  // --------------------------------------------------

  async function handleSend(message: string) {
    const trimmedMessage = message.trim();

    if (
      !sessionId ||
      requestInProgress.current ||
      !trimmedMessage ||
      status === "completed" ||
      status === "emergency"
    ) {
      return;
    }

    requestInProgress.current = true;

    setLoading(true);
    setError(null);

    // Display the patient's message immediately.
    const messageId = addMessage(
      "patient",
      trimmedMessage
    );

    try {
      const response = await sendMessage(
        sessionId,
        trimmedMessage
      );

      updateFromResponse(response);
    } catch (err) {
      console.error("Failed to send message:", err);

      // Remove the optimistic message if the request fails.
      setMessages((previous) =>
        previous.filter(
          (message) => message.id !== messageId
        )
      );

      setError(
        "Unable to process your response. Please try again."
      );
    } finally {
      requestInProgress.current = false;
      setLoading(false);
    }
  }

  // --------------------------------------------------
  // Confirm the patient summary
  // --------------------------------------------------

  async function handleConfirm() {
    if (
      status !== "awaiting_confirmation" ||
      requestInProgress.current
    ) {
      return;
    }

    await handleSend("Yes.");
  }

  // --------------------------------------------------
  // Allow the patient to correct their summary
  // --------------------------------------------------

  function handleCorrection() {
    const input = document.querySelector<HTMLInputElement>(
      ".chat-input-container input"
    );

    if (input) {
      input.focus();

      input.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }

  // --------------------------------------------------
  // Determine current session state
  // --------------------------------------------------

  const isFinished =
    status === "completed" ||
    status === "emergency";

  const isAwaitingConfirmation =
    status === "awaiting_confirmation";

  const showSummary =
    record !== null &&
    (isAwaitingConfirmation ||
      status === "completed");

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <main className="app-container">
      {/* APPLICATION HEADER */}

      <header className="app-header">
        <div>
          <p className="eyebrow">
            DAILY WELLNESS CHECK-IN
          </p>

          <h1>Patient Check-in</h1>

          <p className="subtitle">
            A simple and convenient way to share
            how you're feeling with your care team.
          </p>
        </div>

        <div
          className={`status-badge status-${status}`}
          role="status"
        >
          {status === "completed"
            ? "Completed"
            : status === "emergency"
              ? "Stopped"
              : status === "awaiting_confirmation"
                ? "Review"
                : sessionId
                  ? "In Progress"
                  : "Ready"}
        </div>
      </header>

      {/* REQUIRED HACKATHON DISCLAIMER */}

      <div className="prototype-disclaimer">
        Hackathon prototype. Not a medical device.
        It gives no medical advice and uses made-up
        data only.
      </div>

      {/* WELCOME SCREEN */}

      {status === "not_started" && (
        <section className="welcome-card">
          <h2>
            Welcome to Your Daily Check-in
          </h2>

          <p>
            We'll guide you through a few short
            questions about your mood, pain,
            sleep, and symptoms.
          </p>

          <p>
            Your answers will be organized into
            a summary that you can review and
            confirm before completing your check-in.
          </p>

          <button
            type="button"
            className="primary-button"
            onClick={handleStart}
            disabled={loading}
          >
            {loading
              ? "Starting Check-in..."
              : "Start Check-in"}
          </button>
        </section>
      )}

      {/* CHAT INTERFACE */}

      {sessionId && (
        <section
          className="chat-card"
          aria-label="Patient check-in conversation"
        >
          <div className="chat-header">
            <h2>Daily Check-in</h2>

            <span>
              {status === "completed"
                ? "Check-in completed"
                : status === "emergency"
                  ? "Check-in stopped"
                  : isAwaitingConfirmation
                    ? "Review your summary"
                    : "Conversation active"}
            </span>
          </div>

          <ChatWindow
            messages={messages}
            loading={loading}
          />

          {/* Hide input after completion or emergency */}

          {!isFinished && (
            <ChatInput
              onSend={handleSend}
              disabled={loading}
            />
          )}
        </section>
      )}

      {/* PATIENT SUMMARY */}

      {showSummary && record && (
        <div ref={summaryRef}>
          <CheckinSummary
            record={record}
            completed={status === "completed"}
            loading={loading}
            onConfirm={handleConfirm}
            onCorrect={handleCorrection}
          />
        </div>
      )}

      {/* COMPLETED CHECK-IN */}

      {status === "completed" && (
        <section
          className="completion-card"
          aria-labelledby="completion-heading"
        >
          <div
            className="completion-icon"
            aria-hidden="true"
          >
            ✓
          </div>

          <h2 id="completion-heading">
            Check-in Complete
          </h2>

          <p>
            Thank you for completing your daily
            patient check-in.
          </p>

          <p>
            Your responses have been reviewed
            and confirmed.
          </p>

          <div className="completion-badge">
            Record Confirmed
          </div>
        </section>
      )}

      {/* EMERGENCY STATE */}

      {status === "emergency" && (
        <section
          className="emergency-alert"
          role="alert"
          aria-labelledby="emergency-heading"
        >
          <div
            className="emergency-icon"
            aria-hidden="true"
          >
            !
          </div>

          <div>
            <h2 id="emergency-heading">
              Check-in Stopped
            </h2>

            <p>
              Your response may indicate a
              medical emergency.
            </p>

            <p className="emergency-instruction">
              Please call 911 immediately.
            </p>

            <p>
              This check-in has been stopped
              for safety.
            </p>
          </div>
        </section>
      )}

      {/* ERROR MESSAGES */}

      {error && (
        <div
          className="error-message"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* START ANOTHER CHECK-IN */}

      {isFinished && (
        <div className="new-checkin-container">
          <button
            type="button"
            className="secondary-button"
            onClick={handleStart}
            disabled={loading}
          >
            {loading
              ? "Starting..."
              : "Start New Check-in"}
          </button>
        </div>
      )}
    </main>
  );
}
