import type { ChatMessage } from "../types/checkin";

interface MessageBubbleProps {
  message: ChatMessage;
}

export default function MessageBubble({
  message,
}: MessageBubbleProps) {
  const isPatient = message.role === "patient";

  return (
    <div
      className={`message-row ${
        isPatient ? "patient-row" : "assistant-row"
      }`}
    >
      <div
        className={`message-bubble ${
          isPatient ? "patient-bubble" : "assistant-bubble"
        }`}
      >
        <div className="message-role">
          {isPatient ? "You" : "Check-in Assistant"}
        </div>

        <div className="message-content">
          {message.content}
        </div>
      </div>
    </div>
  );
}
