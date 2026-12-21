import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "../../server/roomManager";

const CHAT_SENDER_COLORS = [
  "#008f6f",
  "#4444dd",
  "#cc3344",
  "#b06000",
  "#7733bb",
  "#007788"
];

interface OracleFooterBarProps {
  isLogOpen: boolean;
  onSendChat: (text: string) => void;
  onToggleLog: () => void;
}

export function OracleFooterBar({
  isLogOpen,
  onSendChat,
  onToggleLog
}: OracleFooterBarProps) {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const submit = () => {
    const clean = text.trim();
    if (!clean) {
      inputRef.current?.focus();
      return;
    }
    onSendChat(clean);
    setText("");
  };

  return (
    <div className="gf-oracle-bar">
      <input
        ref={inputRef}
        type="text"
        maxLength={50}
        className="gf-oracle-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
        aria-label="Mensagem do Oráculo"
      />

      <button
        type="button"
        className="gf-oracle-btn"
        onClick={submit}
        title="Enviar mensagem no chat (Oráculo)"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 5v2h12V8H6Zm0 4v2h8v-2H6Z" />
        </svg>
        <span>Oráculo</span>
      </button>

      <button
        type="button"
        className={`gf-oracle-btn ${isLogOpen ? "active" : ""}`}
        onClick={onToggleLog}
        title="Abrir histórico de mensagens"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l3 2" />
        </svg>
        <span>Histórico</span>
      </button>
    </div>
  );
}

export function FloatingOracleMessages({ messages }: { messages: ChatMessage[] }) {
  if (messages.length === 0) return null;
  return (
    <div className="gf-floating-chats" aria-live="polite">
      {messages.map((msg) => (
        <div key={msg.id} className="gf-floating-chat-item">
          <span
            className="gf-chat-sender"
            style={{ color: CHAT_SENDER_COLORS[msg.colorIndex % CHAT_SENDER_COLORS.length] }}
          >
            {msg.senderName}:{" "}
          </span>
          <span className="gf-chat-text">{msg.text}</span>
        </div>
      ))}
    </div>
  );
}

export function OracleLogDrawer({ messages }: { messages: ChatMessage[] }) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  return (
    <aside className="gf-oracle-drawer" aria-label="Histórico do Oráculo">
      <div className="gf-oracle-drawer-scroll" ref={scrollRef}>
        {messages.length === 0 ? (
          <div className="gf-oracle-empty">Nenhuma mensagem ainda.</div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="gf-oracle-drawer-row">
              <span
                className="gf-chat-sender"
                style={{ color: CHAT_SENDER_COLORS[msg.colorIndex % CHAT_SENDER_COLORS.length] }}
              >
                {msg.senderName}:{" "}
              </span>
              <span className="gf-chat-text">{msg.text}</span>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
