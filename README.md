# RapidResQ - Ambulance Dispatch Backend

This repo contains a Django-based backend for a quick ambulance dispatch system. It supports PostGIS geospatial queries, a Celery auto-dispatch worker, realtime WebSocket endpoints (Channels), and FCM integration hooks.

Quick start (local using Docker Compose):

1. Copy `.env.example` to `.env` and adjust variables.
2. Build and run:

```powershell
docker-compose up --build
```

This will start PostGIS, Redis, the Django app (Daphne), and a Celery worker.

APIs:
- OpenAPI schema: `/api/schema/`
- Swagger UI: `/api/docs/`

Run tests (locally requires PostGIS & Redis running, easiest via docker-compose):

```powershell
docker-compose up -d db redis
pip install -r requirements.txt
python manage.py migrate
pytest -q
```

Demo flow (end-to-end locally):
1. Start services: `docker-compose up --build`
2. Use `python scripts/load_test.py --drivers 20 --jobs 50` to create ambulances and jobs.
3. Watch `/api/jobs/` and `/api/ambulances/` to see assignments. Connect a websocket client to `ws://localhost:8000/ws/telemetry/` to observe telemetry messages.

Demo frontend:
- A tiny demo page is included at `static/demo.html`. Open it in your browser while the server is running (or serve static files and visit `http://localhost:8000/static/demo.html`) to connect to `ws://localhost:8000/ws/jobs/` and `ws://localhost:8000/ws/telemetry/`, create jobs, and send telemetry pings.

If you'd like, I can now:
- Add a small demo frontend (HTML + JS) for callers and drivers to connect via websockets, or
- Generate and commit a full OpenAPI YAML by running the server and fetching `/api/schema/` and saving it.

Supabase: recommended for hosted Postgres+Realtime. Use Supabase for production DB and realtime; set connection details in env.

Deployment: recommended Render (has free tier for small projects). See `deploy/` for manifests and `.github/workflows/ci.yml` (TODO)

Notes on hosted providers & limits:
- **Supabase**: Recommended for ease (Postgres + PostGIS + Realtime). Free tier has limits on row counts, bandwidth and realtime connections — monitor for heavy telemetry. You can start local with PostGIS and migrate to Supabase.
- **Render**: Good for web + workers. Free tier has instance sleep and limited CPU; background workers may be suspended on idle.
- **Railway**: Frequent free-tier changes; credit-based promotions sometimes available. Check instance sleep and connection limits; recommend paid plan for production.
- **PlanetScale**: MySQL-based, not Postgres — incompatible with PostGIS. Not suitable unless you migrate geospatial handling.
- **ElephantSQL**: Managed Postgres but the free plan is very limited (connection and row limits). For PostGIS you need a plan that supports extensions; ElephantSQL free tier often lacks PostGIS.

Supabase setup (high level):
1. Create Supabase project and database.
2. Enable PostGIS extension (SQL: `CREATE EXTENSION IF NOT EXISTS postgis;`).
3. In Supabase Settings -> Database, copy connection string and set env vars in deployment (`POSTGRES_HOST`, `POSTGRES_USER`, etc.).
4. Use Supabase Realtime or replication to stream telemetry; alternately keep the realtime layer in Channels for local/dev and Supabase Realtime in cloud.

Next steps you may want me to do:
- Wire FCM fully (upload service account JSON and set `FIREBASE_CREDENTIALS`),
- Generate full OpenAPI YAML and commit it,
- Add example frontend to demo realtime updates.

Automated demo client:
- `scripts/demo_client.py` — runs a demo flow: driver login, opens websocket connections, and caller creates a job. Usage:

```powershell
python scripts/demo_client.py --server http://localhost:8000 --ambulance amb1 --driver "Driver One"
```

Notes:
- After model changes (`Driver.token`, `Job.caller_fcm_token`) create migrations:

```powershell
python manage.py makemigrations
python manage.py migrate
```

Would you like me to now (pick one):
- A) Create and commit Django migration files here, run tests in CI,
- B) Harden driver authentication (link to Django User and use standard DRF token/session auth), or
- C) Add a small frontend visualizer for the automated demo client?

I implemented option B (linked Drivers to `django.contrib.auth` Users and switched to DRF TokenAuthentication) and option C (added `static/visualizer.html` which shows a Leaflet map with ambulances and jobs and subscribes to websocket updates).

Visualizer:
- Open `http://localhost:8000/static/visualizer.html` (or open `static/visualizer.html` file) while the server is running.

Auth changes:
- Use `POST /api/driver-auth/login/` with `{ "name": "Driver One", "ambulance_identifier": "amb1" }` to receive a DRF token.
- Use `Authorization: Token <token>` header to call protected endpoints like `POST /api/driver-actions/accept/`.
