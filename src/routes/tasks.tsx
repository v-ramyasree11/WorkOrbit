import { createFileRoute } from "@tanstack/react-router";
import { TasksWorkspace } from "../components/workorbit/tasks";
import { pageHead, taskSearchSchema } from "../services/route-config";
export const Route = createFileRoute("/tasks")({
  validateSearch: taskSearchSchema,
  head: () =>
    pageHead("All tasks", "Assign, organize, and track your team’s commitments in one workspace."),
  component: Tasks,
});
function Tasks() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <TasksWorkspace search={search} onSearch={(next) => navigate({ search: next })} />;
}
