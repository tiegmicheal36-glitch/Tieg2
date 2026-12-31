# Mount Zion City — Frontend

React + TypeScript + Vite app for Mount Zion City. It opens directly to the guest-accessible app overview. Login and Sign Up screens are not exposed in this version and can be added later.

## Local setup

1. Run `npm install`.
2. Copy `.env.example` to `.env`.
3. Set `VITE_API_URL` to the public Railway API base URL ending in `/api`.
4. Run `npm run dev`.
5. Run `npm run build` before deployment.

## Authentication API (not exposed in the app yet)

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`

Remember me stores the session in local storage when selected; otherwise the session uses session storage. Passwords are never stored in frontend storage.

## GitHub Pages

The included workflow builds the app with `GITHUB_PAGES=true` and uses the repository name as the Vite base path. The published app URL is `https://tiegmicheal36-glitch.github.io/Tieg2/`.

Add a repository Actions variable named `VITE_API_URL` containing the public backend API base URL ending in `/api` (for example, `https://your-backend.example/api`). Configure the backend `FRONTEND_ORIGIN` with `https://tiegmicheal36-glitch.github.io` only; do not include `/Tieg2/`. The backend is not included in this repository, so authentication and API-backed content require that real backend URL to be configured.

## Current implementation limits

This archive is an initial starter project, not the complete feature set in the Mount Zion City specification. The current frontend contains starter views for the city modules and a five-item mobile bottom navigation. It does not yet implement all module workflows, media upload screens, complete profile editing, examination engine, coin ledger, real-time community, notification centre, or all administrative department tools. These need matching backend endpoints and should not be represented as complete until implemented and tested.

The current app uses its existing page-state navigation; it has not yet been migrated to React Router. Profile-picture upload is also not wired because the backend has no media upload endpoint yet.
