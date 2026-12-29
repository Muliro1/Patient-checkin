import { useState } from "react";
import type { FormEvent } from "react";

interface ChatInputProps {
  onSend: (message: string) => Promise<void>;
  disabled: boolean;
}

export default function ChatInput({
  onSend,
  disabled,
}: ChatInputProps) {
  const [message, setMessage] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || disabled) {
      return;
    }

    setMessage("");

    await onSend(trimmedMessage);
  }

  return (
    <form
      className="chat-input-container"
      onSubmit={handleSubmit}
    >
      <input
        type="text"
        value={message}
        onChange={(event) =>
          setMessage(event.target.value)
        }
        placeholder="Type your response..."
        disabled={disabled}
        aria-label="Your response"
      />

      <button
        type="submit"
        disabled={disabled || !message.trim()}
      >
        Send
      </button>
    </form>
  );
}
