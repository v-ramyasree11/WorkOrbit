import { createFileRoute } from "@tanstack/react-router";
import { TasksWorkspace } from "../components/workorbit/tasks";
import { pageHead, taskSearchSchema } from "../services/route-config";
export const Route = createFileRoute("/my-tasks")({
  validateSearch: taskSearchSchema,
  head: () =>
    pageHead("My tasks", "Your assigned commitments, upcoming deadlines, and completed work."),
  component: MyTasks,
});
function MyTasks() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <TasksWorkspace mine search={search} onSearch={(next) => navigate({ search: next })} />;
}
