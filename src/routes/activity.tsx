import { createFileRoute } from "@tanstack/react-router";
import { ActivityWorkspace } from "../components/workorbit/activity";
import { pageHead, sectionSearchSchema } from "../services/route-config";
export const Route = createFileRoute("/activity")({
  validateSearch: sectionSearchSchema,
  head: () =>
    pageHead(
      "Activity history",
      "A chronological record of assignments, commitments, updates, and completed work.",
    ),
  component: Activity,
});
function Activity() {
  const { filter, q } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ActivityWorkspace
      filter={filter ?? ""}
      q={q ?? ""}
      onSearch={(next) => navigate({ search: next })}
    />
  );
}
