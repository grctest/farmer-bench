# Stage 1 — Server composition and entry

## Documented contract

`lat.md/operator-dashboard.md#Server composition` says `createServerApp` builds one Elysia instance (security hooks, config, run, season, lens, job, model and session routes, the error mapper and optional static serving), `parseServeArgs` parses all serve flags (including the 32-character minimum token), and `runServeCommand` loads settings, verifies the data directory, loads the catalog, starts the job runner and listener, and stops both on `SIGINT`/`SIGTERM`.

## What works

- `src/_elysia/app/src/app.ts#createServerApp` mounts `securityPlugin`, the `onError` error mapper (registered before routes so it sees API throws), `@elysia/openapi` at `/api/openapi` with `provider: null`, and all route modules: `createAuthRoutes`, `createConfigRoutes`, `createModelRoutes`, `createLensRoutes`, `createRunRoutes`, `createSeasonRoutes`, `createJobRoutes`, `createSessionRoutes`, plus optional `staticRoutes`.
- `src/_elysia/app/src/serve-args.ts#parseServeArgs` validates `--port`, `--host`, `--data-dir`, `--token`, `--token-ttl`, `--session-idle`, `--secure-cookies`, `--api-only`, `--dev`, `--no-open`, and enforces `MIN_OPERATOR_TOKEN_LENGTH` (`32`).
- `src/_elysia/app/src/serve.ts#runServeCommand` rejects a non-loopback bind without `--token`, wires `ProviderKeyStore`, `ServerSettingsStore`, `JobRunner.restore()`, `SessionManager.recover()`, static-build existence, and signal handlers.
- Probe: `bun test tests/serve-args.test.ts` → 7 pass / 0 fail. Probe: constructed a real `createServerApp` with a temp data dir and token; `GET /api/health` returned `200 api_ok`.

## Broken or missing

- No test in the repository imports `createServerApp` (`rg -n "createServerApp" src tests` only finds `app.ts` and `serve.ts`). Route composition is therefore unverified by the committed suite; a wiring regression (missing `.use`) would not be caught.

## Fix

- Add an end-to-end smoke test that builds `createServerApp` with a temp data dir and asserts `/api/health`, `/api/config` 401 without a token, `/api/auth/session` exchange, `/api/runs`, `/api/jobs`, and static fallback. Keep the same temp-dir pattern used by the local smoke probe.
