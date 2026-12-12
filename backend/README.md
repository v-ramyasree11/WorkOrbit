# WorkOrbit backend

## Run on Windows (VS Code terminal, inside `backend/`)
```
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn main:app --reload
```
API: http://127.0.0.1:8000 · Swagger: http://127.0.0.1:8000/docs · Tests: `python -m pytest -q`
Delete `workorbit.db` to reset the demo data.

## Files
- `main.py` app, CORS, scheduler, all routes
- `config.py` environment settings and IST clock
- `database.py` SQLite tables
- `schemas.py` request validation
- `services.py` notifications, statistics, automation
- `ai.py` LLM extraction, demo fallback, briefing
- `seed.py` demo users and tasks
- `tests/` API tests

## Frontend connection (not wired yet)
Set `VITE_API_BASE_URL=http://127.0.0.1:8000/api` in a `.env.local` file at the project root.
Send `X-User-Id: manager | rahul | priya` with each request. This is a demo role, **not authentication**.

| Screen | Endpoints |
|---|---|
| Assistant | POST /api/ai/extract, GET /api/commitments, PATCH /api/commitments/{id}, POST /api/tasks (with draftId) |
| Tasks | GET/POST /api/tasks, GET/PATCH/DELETE /api/tasks/{id}, PATCH /api/tasks/{id}/status |
| Team | GET /api/employees, GET /api/employees/{id} |
| Notifications | GET /api/notifications, PATCH /api/notifications/{id}/read or /unread, PATCH /api/notifications/read-all |
| Dashboard | GET /api/dashboard/metrics, /team-progress, POST /api/ai/briefing, POST /api/automation/run |
| Activity | GET /api/activity |
| Settings | GET /api/health, GET/PUT /api/settings |
