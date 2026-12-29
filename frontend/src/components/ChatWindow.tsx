import { useEffect, useRef } from "react";

import MessageBubble from "./MessageBubble";

import type { ChatMessage } from "../types/checkin";

interface ChatWindowProps {
  messages: ChatMessage[];
  loading: boolean;
}

export default function ChatWindow({
  messages,
  loading,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  return (
    <div className="chat-window" aria-live="polite">
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
        />
      ))}

      {loading && (
        <div className="message-row assistant-row">
          <div className="message-bubble assistant-bubble">
            <div className="message-role">
              Check-in Assistant
            </div>

            <div className="typing-indicator">
              Processing your response...
            </div>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
