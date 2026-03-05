"use client";

import { useState, useRef, useEffect } from "react";
import {
  Send,
  User,
  Bot,
  Phone,
  Calendar,
  Clock,
  MapPin,
  AlertCircle,
  ChevronDown,
  Loader2,
  RotateCcw,
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  time: string;
  isError?: boolean;
}

const getTime = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const quickActions = [
  { text: "Book an appointment", icon: Calendar },
  { text: "What are your hours?", icon: Clock },
  { text: "Where are you located?", icon: MapPin },
  { text: "Emergency dental care?", icon: AlertCircle },
];

export default function DentaBotPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: crypto.randomUUID(),
      role: "assistant",
      content:
        "Welcome to MPS Dental! I can help you book an appointment, check our hours, or answer questions about our services. How can I help you smile today?",
      time: getTime(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const streamingMessageIdRef = useRef<string | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isStreaming]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollToBottom(!isNearBottom);
    };
    el.addEventListener("scroll", handleScroll);
    return () => el.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToBottom = () => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  };

  const handleSend = async (textToProcess?: string) => {
    const text = (textToProcess ?? input).trim();
    if (!text || isStreaming) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      time: getTime(),
    };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setIsStreaming(true);
    inputRef.current?.focus();

    const assistantId = crypto.randomUUID();
    streamingMessageIdRef.current = assistantId;
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", time: "" },
    ]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!res.ok || !res.body) throw new Error("Stream failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullText += decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: fullText } : m
          )
        );
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, time: getTime() } : m
        )
      );
    } catch (err) {
      console.error("Chat error:", err);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content:
                  "Sorry, something went wrong. Please try again or call the office at (214) 555-0183.",
                time: getTime(),
                isError: true,
              }
            : m
        )
      );
    } finally {
      streamingMessageIdRef.current = null;
      setIsStreaming(false);
    }
  };

  const showQuickActions = messages.length <= 2 && !isStreaming;
  const lastMessage = messages[messages.length - 1];
  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
  const canRetry =
    lastMessage?.isError &&
    lastUserMessage &&
    !isStreaming;

  const handleRetry = () => {
    if (!canRetry || !lastUserMessage) return;
    const messagesWithoutError = messages.slice(0, -1);
    const assistantId = crypto.randomUUID();
    streamingMessageIdRef.current = assistantId;
    setIsStreaming(true);
    setMessages([
      ...messagesWithoutError,
      { id: assistantId, role: "assistant", content: "", time: "" },
    ]);
    (async () => {
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: messagesWithoutError.map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
        });
        if (!res.ok || !res.body) throw new Error("Stream failed");
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let fullText = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          fullText += decoder.decode(value, { stream: true });
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: fullText } : m
            )
          );
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, time: getTime() } : m
          )
        );
      } catch (err) {
        console.error("Chat error:", err);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content:
                    "Sorry, something went wrong. Please try again or call the office at (214) 555-0183.",
                  time: getTime(),
                  isError: true,
                }
              : m
          )
        );
      } finally {
        streamingMessageIdRef.current = null;
        setIsStreaming(false);
      }
    })();
  };

  return (
    <div className="flex h-screen flex-col bg-slate-50 font-sans text-slate-900 selection:bg-blue-200">
      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-6">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 shadow-md">
            <Bot size={22} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight text-slate-800 sm:text-xl">
              MPS Dental Assistant
            </h1>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="relative flex h-2 w-2 sm:h-2.5 sm:w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 sm:h-2.5 sm:w-2.5" />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
                AI Assistant • Online
              </span>
            </div>
          </div>
        </div>
        <a
          href="tel:2145550183"
          className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
          aria-label="Call office"
        >
          <Phone size={20} />
        </a>
      </header>

      {/* Clinic Info card - visible on larger screens only */}
      <aside
        className="fixed top-24 right-8 hidden w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl lg:block"
      >
        <div>
          <div className="flex items-center gap-2">
            <MapPin size={18} className="text-blue-600" />
            <span className="font-semibold text-slate-800">Location</span>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            4720 Maple Avenue, Suite 200
            <br />
            Dallas, TX 75219
          </p>
          <a
            href="https://maps.google.com/?q=4720+Maple+Avenue+Suite+200+Dallas+TX+75219"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm font-medium text-blue-600 underline-offset-2 hover:underline"
          >
            Get Directions →
          </a>
        </div>
        <div className="mt-4 border-t border-slate-200 pt-4">
          <div className="flex items-center gap-2">
            <Clock size={18} className="text-blue-600" />
            <span className="font-semibold text-slate-800">Office Hours</span>
          </div>
          <ul className="mt-2 space-y-1 text-sm text-slate-600">
            <li>Mon: 8:00 AM – 6:00 PM</li>
            <li>Tue: 10:00 AM – 7:00 PM</li>
            <li>Wed: Closed</li>
            <li>Thu: 8:00 AM – 6:00 PM</li>
            <li>Fri: 8:00 AM – 5:00 PM</li>
            <li>Sat: 8:00 AM – 1:00 PM</li>
            <li>Sun: Closed</li>
          </ul>
          <a
            href="tel:2145550911"
            className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800 transition-colors hover:bg-amber-100"
          >
            <AlertCircle size={16} className="text-amber-600" />
            Emergency: (214) 555-0911
          </a>
        </div>
      </aside>

      {/* Chat area */}
      <main
        ref={scrollRef}
        className="chat-scrollbar flex-1 overflow-y-auto p-4 sm:p-6"
      >
        <div className="mx-auto max-w-3xl space-y-6">
          {messages.map((msg) => {
            const isStreamingPlaceholder =
              msg.role === "assistant" &&
              msg.id === streamingMessageIdRef.current &&
              isStreaming &&
              !msg.content;
            if (isStreamingPlaceholder) return null;

            return (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`flex max-w-[88%] gap-2 sm:max-w-[80%] ${
                    msg.role === "user" ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <div
                    className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-sm ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white"
                        : "border border-slate-200 bg-white text-blue-600"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <User size={14} />
                    ) : (
                      <Bot size={14} />
                    )}
                  </div>
                  <div
                    className={`flex flex-col gap-0.5 ${msg.role === "user" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`rounded-2xl px-4 py-3 text-[15px] leading-relaxed shadow-sm ${
                        msg.role === "user"
                          ? "rounded-tr-sm bg-blue-600 text-white"
                          : msg.isError
                            ? "rounded-tl-sm border border-amber-200 bg-amber-50 text-slate-700"
                            : "rounded-tl-sm border border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      {msg.content || "\u00A0"}
                      {msg.role === "assistant" &&
                        msg.id === streamingMessageIdRef.current &&
                        isStreaming && (
                          <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-blue-500" />
                        )}
                      {msg.isError && (
                        <button
                          onClick={handleRetry}
                          className="mt-2 flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
                        >
                          <RotateCcw size={14} />
                          Try again
                        </button>
                      )}
                    </div>
                    {msg.time && (
                      <span className="px-1 text-[10px] font-medium text-slate-400">
                        {msg.time}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Typing indicator - shows only while waiting for first chunk */}
          {isStreaming &&
            (() => {
              const streamingMsg = messages.find(
                (m) => m.id === streamingMessageIdRef.current
              );
              return !streamingMsg?.content;
            })() && (
            <div className="flex justify-start">
              <div className="flex max-w-[88%] gap-2 sm:max-w-[80%]">
                <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-blue-600 shadow-sm">
                  <Bot size={14} />
                </div>
                <div className="flex h-[52px] items-center gap-1.5 rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 shadow-sm">
                  <span
                    className="h-2 w-2 rounded-full bg-blue-400 animate-bounce"
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className="h-2 w-2 rounded-full bg-blue-400 animate-bounce"
                    style={{ animationDelay: "150ms" }}
                  />
                  <span
                    className="h-2 w-2 rounded-full bg-blue-400 animate-bounce"
                    style={{ animationDelay: "300ms" }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Scroll to bottom button */}
      {showScrollToBottom && (
        <button
          onClick={scrollToBottom}
          className="fixed bottom-28 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-lg transition-colors hover:bg-slate-50 hover:text-slate-800 lg:right-12"
          aria-label="Scroll to bottom"
        >
          <ChevronDown size={20} />
        </button>
      )}

      {/* Input area */}
      <footer className="shrink-0 border-t border-slate-200 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-3xl">
          {showQuickActions && (
            <div className="mb-3 flex flex-wrap gap-2">
              {quickActions.map((action) => (
                <button
                  key={action.text}
                  onClick={() => handleSend(action.text)}
                  className="flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100"
                >
                  <action.icon size={14} />
                  {action.text}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="relative flex items-center"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              disabled={isStreaming}
              autoFocus
              className="w-full rounded-full border border-slate-300 bg-slate-50 py-3.5 pl-5 pr-14 text-slate-700 shadow-sm placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-70"
            />
            <button
              type="submit"
              disabled={isStreaming || !input.trim()}
              className="absolute right-2 flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600"
            >
              {isStreaming ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} className="ml-0.5" />
              )}
            </button>
          </form>
          <p className="mt-3 text-center text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Secured by MPS AI
          </p>
        </div>
      </footer>
    </div>
  );
}
