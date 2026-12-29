import { useRef, useState } from "react";

import ChatWindow from "../components/ChatWindow";
import ChatInput from "../components/ChatInput";
import CheckinSummary from "../components/CheckinSummary";
import CheckinProgress from "../components/CheckinProgress";

import {
  startCheckin,
  sendMessage,
} from "../services/api";

import type {
  ChatMessage,
  ChatResponse,
  PatientRecord,
  CheckinStatus,
  CheckinField,
} from "../types/checkin";


export default function PatientCheckin() {
  const [sessionId, setSessionId] = useState<string | null>(
    null
  );

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [status, setStatus] = useState<
    CheckinStatus | "not_started"
  >("not_started");

  const [record, setRecord] = useState<PatientRecord | null>(
    null
  );

  const [currentField, setCurrentField] =
    useState<CheckinField | null>(null);

  const [completedFields, setCompletedFields] =
    useState<CheckinField[]>([]);

  const [skippedFields, setSkippedFields] =
    useState<CheckinField[]>([]);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const requestInProgress = useRef(false);


  // -------------------------------------------
  // Add a message to the conversation
  // -------------------------------------------

  function addMessage(
    role: "assistant" | "patient",
    content: string
  ): string {
    const id = crypto.randomUUID();

    const newMessage: ChatMessage = {
      id,
      role,
      content,
    };

    setMessages((previous) => [
      ...previous,
      newMessage,
    ]);

    return id;
  }


  // -------------------------------------------
  // Update state from FastAPI
  // -------------------------------------------

  function updateFromResponse(
    response: ChatResponse
  ) {
    setSessionId(response.session_id);

    setStatus(response.status);

    setRecord(response.record);

    setCurrentField(response.current_field);

    setCompletedFields(response.completed_fields);

    setSkippedFields(response.skipped_fields);

    addMessage("assistant", response.reply);
  }


  // -------------------------------------------
  // Start a check-in
  // -------------------------------------------

  async function handleStart() {
    if (requestInProgress.current) {
      return;
    }

    requestInProgress.current = true;

    setLoading(true);
    setError(null);

    try {
      const response = await startCheckin();

      setMessages([]);
      setRecord(null);

      setCurrentField(null);
      setCompletedFields([]);
      setSkippedFields([]);

      updateFromResponse(response);

    } catch (err) {
      console.error(err);

      setError(
        "Unable to start the check-in. Please try again."
      );

    } finally {
      requestInProgress.current = false;
      setLoading(false);
    }
  }


  // -------------------------------------------
  // Send a patient response
  // -------------------------------------------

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
      console.error(err);

      setMessages((previous) =>
        previous.filter(
          (item) => item.id !== messageId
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


  // -------------------------------------------
  // Skip the current question
  // -------------------------------------------

  async function handleSkip() {
    if (
      !currentField ||
      requestInProgress.current ||
      status === "awaiting_confirmation" ||
      status === "completed" ||
      status === "emergency"
    ) {
      return;
    }

    await handleSend("Skip it please.");
  }


  // -------------------------------------------
  // Confirm the summary
  // -------------------------------------------

  async function handleConfirm() {
    if (
      status !== "awaiting_confirmation" ||
      requestInProgress.current
    ) {
      return;
    }

    await handleSend("Yes.");
  }


  // -------------------------------------------
  // Focus input for corrections
  // -------------------------------------------

  function handleCorrection() {
    const input =
      document.querySelector<HTMLInputElement>(
        ".chat-input-container input"
      );

    input?.focus();

    input?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }


  // -------------------------------------------
  // Derived UI state
  // -------------------------------------------

  const isFinished =
    status === "completed" ||
    status === "emergency";

  const isAwaitingConfirmation =
    status === "awaiting_confirmation";

  const showSummary =
    record !== null &&
    (isAwaitingConfirmation ||
      status === "completed");

  const canSkip =
    currentField !== null &&
    !loading &&
    !isFinished &&
    !isAwaitingConfirmation;


  // -------------------------------------------
  // Render
  // -------------------------------------------

  return (
    <main className="app-container">

      {/* HEADER */}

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
              : isAwaitingConfirmation
                ? "Review"
                : sessionId
                  ? "In Progress"
                  : "Ready"}
        </div>
      </header>


      {/* REQUIRED DISCLAIMER */}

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
            We'll ask a few short questions about
            your mood, pain, sleep, and symptoms.
          </p>

          <p>
            You can skip questions and review
            your answers before confirming.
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


      {/* PROGRESS INDICATOR */}

      {sessionId && (
        <CheckinProgress
          currentField={currentField}
          completedFields={completedFields}
          skippedFields={skippedFields}
          status={
            status === "not_started"
              ? "in_progress"
              : status
          }
        />
      )}


      {/* CHAT */}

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

          {!isFinished && (
            <>
              <ChatInput
                onSend={handleSend}
                disabled={loading}
              />

              {canSkip && (
                <div className="skip-question-container">
                  <button
                    type="button"
                    className="skip-question-button"
                    onClick={handleSkip}
                    disabled={loading}
                  >
                    Skip Question
                  </button>

                  <span>
                    You can leave this answer blank.
                  </span>
                </div>
              )}
            </>
          )}
        </section>
      )}


      {/* SUMMARY */}

      {showSummary && record && (
        <CheckinSummary
          record={record}
          completed={status === "completed"}
          loading={loading}
          onConfirm={handleConfirm}
          onCorrect={handleCorrection}
        />
      )}


      {/* COMPLETION */}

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


      {/* EMERGENCY */}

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


      {/* ERRORS */}

      {error && (
        <div
          className="error-message"
          role="alert"
        >
          {error}
        </div>
      )}


      {/* NEW SESSION */}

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