import { createFileRoute } from "@tanstack/react-router";
import { SettingsWorkspace } from "../components/workorbit/settings";
import { pageHead } from "../services/route-config";
export const Route = createFileRoute("/settings")({
  head: () =>
    pageHead(
      "Settings",
      "Configure your local workspace, notification preferences, profile, and future API connection.",
    ),
  component: SettingsWorkspace,
});
