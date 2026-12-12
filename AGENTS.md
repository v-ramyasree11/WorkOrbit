<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## WorkOrbit architecture
- Keep TanStack file routes and the root shell; section components live in `src/components/workorbit` to preserve the platform router and reuse UI.
- The demo reducer in `src/services/demo-engine.ts` owns task mutations, permissions, derived counts, notifications, and activity; test business rules there to prevent cross-page drift.
- Browser persistence hydrates only in effects and uses a validated versioned state shape; do not read localStorage during SSR.
- Use semantic OKLCH tokens in `src/styles.css`; the enterprise light design uses restrained navy/indigo and dedicated status colors for scanability.
- Keep the HTTP client and typed domain services separate from demo state; a health check does not change the data source or establish authentication.
- Use URL search params for page filters and pagination so navigation and reload retain a view.
