import { createFileRoute } from "@tanstack/react-router";
import { NotificationsWorkspace } from "../components/workorbit/notifications";
import { pageHead, sectionSearchSchema } from "../services/route-config";
export const Route = createFileRoute("/notifications")({
  validateSearch: sectionSearchSchema,
  head: () =>
    pageHead(
      "Notifications",
      "Local deadline reminders, assignment updates, and team completion notifications.",
    ),
  component: Notifications,
});
function Notifications() {
  const { filter } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <NotificationsWorkspace
      filter={filter ?? ""}
      onFilter={(value) => navigate({ search: { filter: value } })}
    />
  );
}
