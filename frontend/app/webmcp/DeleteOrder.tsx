import { useFrontendTool } from "@copilotkit/react-core/v2";
import { z } from "zod";

// ADDED: the doc's snippet is a bare useFrontendTool call (no file, no component).
export function DeleteOrder() {
  useFrontendTool({
    name: "deleteOrder",
    description: "Delete one of the signed-in user's orders",
    parameters: z.object({ orderId: z.string() }),
    handler: async ({ orderId }) => deleteOrder(orderId),
    webmcp: false,
  });

  // ADDED: the doc shows only the useFrontendTool call; the component around it is not on the page.
  return null;
}

// ADDED: deleteOrder is called above but never defined on the page (FINDINGS.md #33). No-op stand-in.
async function deleteOrder(orderId: string) {
  return `Deleted ${orderId}`;
}
