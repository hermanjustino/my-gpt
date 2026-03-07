# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start development server at localhost:3000
npm run build     # Production build (also used in Docker)
npm run lint      # Run ESLint
npm run start     # Start production server (after build)
```

No test framework is configured.

## Architecture

**My GPT** is a Next.js 16 (App Router) chat interface that wraps Claude on Vertex AI behind Google OAuth authentication.

### Request flow

1. **`/` (app/page.tsx)** — Server component. Checks session; redirects authenticated users to `/chat`, shows `SignInButton` otherwise.
2. **`/chat` (app/chat/page.tsx)** — Server component. Requires session or redirects to `/`. Renders `ChatInterface` with the user object.
3. **`components/ChatInterface.tsx`** — Client component. Manages message state, streams SSE responses from `/api/chat`, renders conversation bubbles.
4. **`app/api/chat/route.ts`** — API route (Node.js runtime, 60s max). Validates session, obtains a GCP access token via Application Default Credentials (`google-auth-library`), then proxies a streaming request to the Vertex AI Anthropic endpoint and pipes the SSE response directly to the client.
5. **`app/api/auth/[...nextauth]/route.ts`** — NextAuth catch-all route delegating to `lib/auth.ts`.
6. **`lib/auth.ts`** — NextAuth config: Google OAuth provider, JWT strategy, custom sign-in page at `/`.

### Key design decisions

- **No Anthropic SDK** — The chat API calls the Vertex AI REST endpoint directly via `fetch` rather than using `@anthropic-ai/sdk`. ADC (`google-auth-library`) handles token acquisition.
- **SSE proxy** — The API route pipes Vertex AI's SSE stream directly to the browser. The client parses `delta.text` from each `data:` line.
- **Standalone output** — `next.config.ts` sets `output: "standalone"` for Docker deployment. The Dockerfile copies `.next/standalone` + `.next/static` and runs `node server.js` on port 8080.

## Environment Variables

Required in `.env.local` for local development:

| Variable | Purpose |
|---|---|
| `GOOGLE_CLIENT_ID` | OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | OAuth client secret |
| `NEXTAUTH_SECRET` | NextAuth JWT secret |
| `NEXTAUTH_URL` | Full URL of the app (e.g. `http://localhost:3000`) |
| `GCP_PROJECT_ID` | GCP project for Vertex AI calls |
| `GCP_REGION` | GCP region |
| `VERTEX_AI_MODEL` | Model ID (e.g. `claude-sonnet-4-6`) |

Local dev uses Application Default Credentials — run `gcloud auth application-default login` before starting the dev server.

## GCP / Deployment

- **Cloud Build** (`cloudbuild.yaml`): builds Docker image → pushes to Artifact Registry → deploys to Cloud Run in `northamerica-northeast2`. Secrets are injected from Secret Manager at deploy time.
- **`create-secrets.sh`**: helper to create/replace the three Secret Manager secrets from environment variables.
- **`grant-permissions.sh`**: grants required IAM roles to the compute service account (Artifact Registry writer, Cloud Run admin, Secret Manager accessor, Vertex AI user, etc.).
- **`test-models.sh`**: smoke-tests availability of several Claude model versions on Vertex AI using ADC.
