"use client"; // CHANGED: hooks need a client component.

// HARNESS: this page file (chat box, layout, weather card) added for this demo, not in the doc.
// The doc's Complete example is only the message list and the bubbles.
import { useState } from "react";
import { useAgent, useCopilotKit } from "@copilotkit/react-core/v2";
import { ToolRenderers } from "../../../generative-ui/tool-rendering/tool-renderers"; // HARNESS: weather card, from the Tool Rendering page
import { MessageList } from "./message-list";

function Chat() {
  // `send` is from the doc's Minimal example. CHANGED: agent id.
  const { agent } = useAgent({ agentId: "headless-complete" });
  const { copilotkit } = useCopilotKit();
  const [input, setInput] = useState("");

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || agent.isRunning) return;
    agent.addMessage({
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    });
    setInput("");
    void copilotkit.runAgent({ agent }).catch((err) => {
      console.error("[headless-complete] runAgent failed", err);
    });
  };

  // HARNESS: layout and chat box added for this demo, not in the doc.
  return (
    <div className="mx-auto flex h-screen max-w-2xl flex-col gap-4 p-6 pb-20">
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto">
        <MessageList messages={agent.messages} />
        {agent.isRunning && <div aria-busy="true" className="text-sm text-gray-500">…</div>}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <textarea
          className="flex-1 rounded border p-2"
          rows={1}
          placeholder="Type a message"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
        />
        <button type="submit" className="rounded bg-black px-4 text-white">Send</button>
      </form>
    </div>
  );
}

export default function HeadlessCompletePage() {
  return (
    <>
      <ToolRenderers />
      <Chat />
    </>
  );
}
