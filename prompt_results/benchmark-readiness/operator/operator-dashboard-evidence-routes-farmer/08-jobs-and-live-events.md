# Stage 8 — Jobs and live events

## Documented contract

`lat.md/operator-dashboard.md#Jobs and live events` says `buildJobCommand` maps the closed request union to a CLI argv with no shell/glob/client path and adds the data directory explicitly; `childEnvironment` inherits only an allowlisted environment and layers managed provider keys; `JobRegistry` retains `MAX_PERSISTED_JOBS` = 50 records, a 500-event ring and a bounded log ring; `JobRunner` enforces concurrency/queue caps, spawns children, tails season progress and escalates cancellation `SIGTERM`→`SIGKILL`; `JOB_HISTORY_FILE` reloads at most 50; `tailSeasonProgress` follows `progress.jsonl`; SSE replays by `Last-Event-ID`.

## What works

- `src/_elysia/app/src/jobs/kinds.ts#buildJobCommand` builds argv arrays only (`[execPath, cliEntryPath, ...]`), pushes explicit `--data-dir`, and only emits `--session-span` from the typed `SESSION_SPAN_DAYS` union.
- `src/_elysia/app/src/jobs/environment.ts#childEnvironment` keeps `FARMBENCH_`/`OLLAMA_` prefixes plus `PATH/HOME/TMPDIR/LANG/LC_ALL/TZ/OPENROUTER_API_KEY/OPENCODE_API_KEY` and sets `FARMBENCH_DATA_DIR` explicitly. Probe: `{PATH, OPENROUTER_API_KEY, FARMBENCH_DATA_DIR}` kept, `AWS_SECRET_ACCESS_KEY` dropped.
- `src/_elysia/app/src/jobs/registry.ts#JobRegistry` / `persistence.ts#JOB_HISTORY_FILE` / `MAX_PERSISTED_JOBS` bound records; `runner.ts#JobRunner` enforces concurrency and queue limits, streams lines through `drainOutputLines`, tails progress, and escalates cancellation.
- `src/_elysia/app/src/routes/jobs.ts` exposes `POST /api/jobs`, `GET /api/jobs`, `GET /api/jobs/:jobId` (with logs), `DELETE /api/jobs/:jobId`, and `GET /api/jobs/:jobId/events` with `Last-Event-ID` replay.
- Probe through real `createServerApp`: `GET /api/jobs` → `200 api_ok`; `POST /api/jobs` (mock season) → `202 api_ok`.
- Tests: `tests/jobs.test.ts`, `job-persistence.test.ts`, `sse.test.ts`, `kinds.test.ts` pass; `sse.test.ts` covers named framing, replay ring cap, slow-client byte-budget closure, and subscriber release.

## Broken or missing

- No defect found in the job/SSE path. `childEnvironment` intentionally allows any `FARMBENCH_`-prefixed variable (documented prefix allowlist); that is broad, but the prefix is owned by the application.

## Fix

- None required. Consider narrowing the `FARMBENCH_` prefix to an explicit list if new secret-bearing variables are ever introduced.
