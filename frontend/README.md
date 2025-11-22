# RapidResQ Frontend

This is a Vite + React frontend for the RapidResQ dispatch backend.

Quick start

1. Install dependencies:

```bash
cd frontend
npm install
```

2. Run dev server:

```bash
npm run dev
```

Open http://localhost:5173

Configuration

- API base URL: set `VITE_API_BASE` environment variable (default `http://localhost:8000/api`).

Docker (optional)

A Dockerfile is provided for building a production image.

Notes

- Uses `react-leaflet` for map integration (requires leaflet CSS). If you need an advanced map view, we can add a full telemetry map component.
- The frontend uses token-based auth returned by `/api/driver-auth/login/` and stores token in `localStorage`.
