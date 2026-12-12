# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## WorkOrbit

WorkOrbit is a frontend-only workflow management demo. All tasks, commitments,
notifications, activity, role selection, and preferences are saved in this browser
under `workorbit-demo-v1`. No hosted database, external AI, or message delivery is
connected. Clear that key to restore the original sample workspace.

### Demo behavior

- Manager can create, edit, assign, delete, and review commitments.
- Employee sees assigned tasks and can change only their status. Demo roles are
  presentation controls, not production authentication.
- AI extraction always returns the documented three sample commitments regardless
  of input. Only explicit approval creates a task.
- Analytics derive from the shared task state. Deadline views and automatic local
  alerts use the clearly displayed reference date, December 12, 2026.
- Initial staff, job titles, emails, and meeting content are sample data.

### FastAPI integration

The typed service modules under `src/services` are independent from demo state.
Configure `VITE_API_BASE_URL` at build time, or enter a URL in Settings for a real
health check. The check calls `GET /health` and accepts a JSON `status` of `ok` or
`healthy`; the backend must permit this app's origin through CORS. A successful
health check does not switch the app away from demo data.

Prepared service contracts:

- `GET /tasks`, `POST /tasks`, `PATCH /tasks/{id}`, `DELETE /tasks/{id}`
- `GET /employees`, `GET /employees/{id}`
- `GET /notifications`, `PATCH /notifications/{id}/read`
- `POST /auth/login`, `GET /auth/me` with a bearer token

Data models are in `src/types/workorbit.ts`. When the independent backend is ready,
replace the demo adapter with the typed services, add real session handling and
server-side authorization, and use live dates. No credentials are embedded.

### Verification

`bun run test --maxWorkers=2` runs the routing and business-rule tests. The app uses
TanStack Start's supported file router rather than introducing a second router.
