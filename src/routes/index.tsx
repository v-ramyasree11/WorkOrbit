import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "../components/workorbit/dashboard";
import { pageHead } from "../services/route-config";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Dashboard",
      "Your centralized overview of team tasks, commitments, deadlines, and progress.",
    ),
  component: Dashboard,
});
