"use client";
// HARNESS: the "Expose every tool" section. OrderSearch (webmcp annotations) and DeleteOrder
// (webmcp: false) under a provider with defaultWebMCPTools. Not recorded (no WebMCP flag in the
// recorder's browser); kept so the section's code runs.
import { CopilotSidebar } from "@copilotkit/react-core/v2";
import { OrderSearch } from "../OrderSearch";
import { DeleteOrder } from "../DeleteOrder";

export default function DefaultToolsPage() {
  return (
    <main style={{ padding: 24 }}>
      <OrderSearch />
      <DeleteOrder />
      <CopilotSidebar />
    </main>
  );
}
