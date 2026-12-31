# Mount Zion City — Frontend

React + TypeScript + Vite app for Mount Zion City. The app opens with a branded splash screen and sign-in page; visitors can choose “Explore without signing in” to browse public sections.

## Local setup

1. Run `npm install`.
2. Copy `.env.example` to `.env`.
3. Set `VITE_API_URL` to the public Railway API base URL ending in `/api`.
4. Run `npm run dev`.
5. Run `npm run build` before deployment.

## Authentication API

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`

Remember me stores the session in local storage when selected; otherwise the session uses session storage. Passwords are never stored in frontend storage.

## Media API preparation

`src/media.ts` contains reusable functions for the standard `GET /media`, `POST /media`, `GET /media/:id`, and `DELETE /media/:id` endpoints. Responses and multipart field names remain untyped until the Railway API contract is supplied. Image management stays unavailable unless `VITE_API_URL` is set and `VITE_MEDIA_API_ENABLED=true`; the admin UI explains that the response contract is still needed and does not claim uploads succeeded.

The app illustrations are lightweight, locally bundled SVGs in `src/assets/`, so they work on GitHub Pages and do not depend on temporary image-host URLs.

## GitHub Pages

The included workflow builds the app with `GITHUB_PAGES=true` and uses the repository name as the Vite base path. The published app URL is `https://tiegmicheal36-glitch.github.io/Tieg2/`.

Add a repository Actions variable named `VITE_API_URL` containing the public backend API base URL ending in `/api` (for example, `https://your-backend.example/api`). Configure the backend `FRONTEND_ORIGIN` with `https://tiegmicheal36-glitch.github.io` only; do not include `/Tieg2/`. The backend is not included in this repository, so authentication and API-backed content require that real backend URL to be configured.

## Backend-dependent features

The frontend keeps its existing authentication and content endpoints. Examination workflows, result records, live notifications, full user/admin management, and image storage require corresponding Railway backend routes. Their screens communicate when data or integration is unavailable rather than inventing API response fields. The image service is prepared but must be connected to the final multipart and response contract before upload, replacement, preview, or deletion can be enabled.
