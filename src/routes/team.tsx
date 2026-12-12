import { createFileRoute } from "@tanstack/react-router";
import { TeamWorkspace } from "../components/workorbit/team";
import { pageHead } from "../services/route-config";
export const Route = createFileRoute("/team")({
  head: () =>
    pageHead("Team management", "Explore employee profiles, workloads, and team performance."),
  component: TeamWorkspace,
});
