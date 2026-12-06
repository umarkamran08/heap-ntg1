// ADDED: the "Expose every tool" section shows only the provider JSX (titled layout.tsx); the
// import and the layout function around it are not on the page.
import { CopilotKitProvider } from "@copilotkit/react-core/v2";

export default function DefaultToolsLayout({ children }: { children: React.ReactNode }) {
  return (
    // CHANGED: agentId="antigravity_agent" added; the doc's provider names no agent (see FINDINGS.md #35).
    <CopilotKitProvider runtimeUrl="/api/copilotkit" agentId="antigravity_agent" defaultWebMCPTools>
      {children}
    </CopilotKitProvider>
  );
}
