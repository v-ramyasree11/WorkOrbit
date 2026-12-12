import { createFileRoute } from "@tanstack/react-router";
import { AssistantWorkspace } from "../components/workorbit/assistant";
import { pageHead } from "../services/route-config";
export const Route = createFileRoute("/assistant")({
  head: () =>
    pageHead(
      "AI Assistant",
      "Explore sample commitment extraction and turn reviewed meeting outcomes into tasks.",
    ),
  component: AssistantWorkspace,
});
