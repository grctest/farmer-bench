# Implementation roadmap

This document sequences the work into milestones that can be shipped, tested, and reviewed independently. Effort values are rough engineer-days for one experienced engineer and are meant for ordering, not commitments.

## 1. Milestone map

| Milestone | Outcome | Depends on | Estimate |
|---|---|---|---|
| M0 | Server skeleton, protocol, static serving, `farmbench serve` | none | 4-6 d |
| M1 | Read-only runs, replay, timeline, report, seasons API | M0 | 6-9 d |
| M2 | Astro shell, overview, runs, replay, seasons screens | M1 | 8-12 d |
| M3 | Jobs: start, stream, cancel AI runs and seasons | M1, M2 | 5-7 d |
| M4 | Human session core: provider, turn queue, persistence, scoring | M0, M1 | 10-14 d |
| M5 | Human play UI: tools, forms, batch, map, history, resume | M2, M4 | 12-18 d |
| M6 | Copilot, advisor, mode switching, compare | M5 | 8-12 d |
| M7 | Hardening, docs, accessibility, performance, beta | all | 6-9 d |

Total: roughly 59-87 engineer-days for one engineer, or about 8-12 weeks. Parallelizing server and web work can shorten the calendar time.

## 2. M0: Server skeleton

Goal: the Elysia app starts, serves the Astro build, and exposes health and config.

Tasks:

- M0-01: Build the server entry in `src/_elysia/app/src/index.ts` around `createServerApp()`. Keep `farmbench serve` as a thin alias if it is retained.
- M0-02: Add `src/_elysia/app/src/protocol.ts` with envelopes, error codes, and health/config types.
- M0-03: Add the Elysia route table, request ids, and graceful shutdown.
- M0-04: Add `request.ts` with body limits, content type checks, and JSON parsing.
- M0-05: Add `static.ts` using `staticPlugin` from `@elysia/static` over `src/_astro/dist` with `indexHTML: true`; declare `@elysia/static` in the Elysia app (the root already has it).
- M0-06: Add `--port`, `--host`, `--data-dir`, `--token`, `--no-open`, `--api-only`, `--dev` parsing. Reuse the existing flag spec style from `cli/args.ts`.
- M0-07: Add `GET /api/health` and `GET /api/config` with redaction, plus `@elysia/jwt` signing and verification for the optional `--token` auth.
- M0-08: Complete the Astro setup: add `@astrojs/react`, the `/api` proxy, `AppShell.astro`, and the first pages. Wire `bun run dev` through `concurrently` over both projects.
- M0-09: Add `serve` help text and update the CLI help test if the alias remains.
- M0-10: Add unit tests for protocol, request parsing, and config redaction in the Elysia project.

Acceptance:

- `bun run dev` starts both the Elysia API and the Astro dev server from one command.
- `bun run --cwd src/_elysia/app dev` starts the API and responds on `127.0.0.1:4310`.
- `GET /api/health` returns version and uptime.
- `GET /api/config` never contains an API key.
- `SIGINT` shuts down cleanly.
- Root `bun run types`, `bun run lint`, and `bun run arch` pass, plus `web:check` and `serve:types`.

## 3. M1: Read-only evidence API

Goal: every read view the dashboard needs is available and tested.

Tasks:

- M1-01: `paths.ts` with `runRef` encoding, identity validation, and data-dir containment.
- M1-02: `redact.ts` projections for run list, run detail, manifest, score, and season.
- M1-03: Add a persistence helper `listManagedRuns(dataDir)` that enumerates run directories safely. Keep it in `persistence/run-directory.ts` or `run-manager.ts` with tests.
- M1-04: `GET /api/runs` with filters and pagination.
- M1-05: `GET /api/runs/:runRef` using `inspectRun` and read-only stores.
- M1-06: `GET /api/runs/:runRef/replay` using `openReplayCursor`; diff mode using `diffFrames` and `diffFramesWithToolCalls`.
- M1-07: `GET /api/runs/:runRef/replay/state` for one frame.
- M1-08: `GET /api/runs/:runRef/timeline` using `buildRunTimeline`.
- M1-09: `GET /api/runs/:runRef/report` using `buildRunReport` or stored score.
- M1-10: `GET /api/runs/:runRef/narrative` and `/transcript`.
- M1-11: `GET /api/seasons`, `/:seasonId`, `/leaderboard`, `/report`, `/progress`.
- M1-12: Integration fixture helper and tests for every endpoint, including corrupt, missing, and locked runs.

Acceptance:

- All endpoints return typed envelopes.
- Traversal attempts fail closed.
- Read-only opens never create a database.
- A missing run returns `404`, not a stack trace.
- Replay paging preserves absolute indices.
- Tests run in under 30 seconds.

## 4. M2: Astro shell and read-only screens

Goal: a usable dashboard for inspection.

Tasks:

- M2-01: Astro pages, `AppShell.astro`, `route-query.ts`, shadcn setup, theme tokens, and common components.
- M2-02: API client, `@nanostores/query` stores, and SSE hook.
- M2-03: Overview screen with config, catalog, recent runs, recent seasons.
- M2-04: Runs list with filters and pagination.
- M2-05: Run detail summary, replay, timeline, report, and transcript tabs.
- M2-06: Frame slider, diff panel, and state inspector.
- M2-07: Seasons list, leaderboard, and progress.
- M2-08: Empty, loading, and error states for every screen.
- M2-09: `web:types`, `web:lint`, and `web:build` in `check`.
- M2-10: Pure reducer and `route-query` tests.

Acceptance:

- Every M1 endpoint is visible in the UI.
- Keyboard navigation works on the main flows.
- No page requires a manual refresh to see a completed read.
- Bundle under 300 KB gzipped.

## 5. M3: Jobs and live AI runs

Goal: start, watch, and cancel AI work from the dashboard.

Tasks:

- M3-01: `jobs/kinds.ts` closed union and argv builders.
- M3-02: `jobs/registry.ts` with caps and state transitions.
- M3-03: `jobs/runner.ts` with `Bun.spawn`, output ring buffer, cancel, and exit mapping.
- M3-04: `POST /api/jobs`, `GET /api/jobs`, `GET /api/jobs/:id`, `DELETE /api/jobs/:id`.
- M3-05: SSE `/api/jobs/:id/events` with `Last-Event-ID`.
- M3-06: Season progress tailing from `progress.jsonl`.
- M3-07: Jobs screen, new job dialog, log viewer, and cancel.
- M3-08: Integration tests with the mock provider and a fake slow job.
- M3-09: Rescan runs after job completion.

Acceptance:

- A mock season runs end to end from the UI.
- Cancel leaves a consistent artifact set.
- No shell is used; argv tests cover injection attempts.
- Concurrent job caps return `429`.

## 6. M4: Human session core

Goal: a human run can be created, played through the API, persisted, resumed, and scored.

Tasks:

- M4-01: Add `onTurn` to `ProviderDayOptions` and call it in `runProviderDay`.
- M4-02: Add `startPhase` support to `runProviderDay` for resume; preserve fresh-session behavior.
- M4-03: `sessions/turn-queue.ts` and its tests.
- M4-04: `sessions/human-provider.ts` implementing `ProviderAdapter`.
- M4-05: `sessions/observation.ts` and `sessions/tools.ts`.
- M4-06: `sessions/manager.ts` with one session per run, caps, and lifecycle.
- M4-07: `POST /api/sessions`, `GET /api/sessions/:id`, `POST /turn`, `/advance`, `/tools`, `/history`, `DELETE`.
- M4-08: Session SSE events.
- M4-09: Managed run creation with phase snapshots and provider-turn recording.
- M4-10: Finalization through `executeAttempt` or the extracted finalize helper; result card and human index.
- M4-11: Resume from the latest snapshot on server start.
- M4-12: Human board builder and AI board exclusion.
- M4-13: Parity tests: human calls equal AI calls on the same seed.
- M4-14: Integration test: play a day, restart, resume, finish a short horizon, verify the board split.

Acceptance:

- A scripted human session completes a short run and produces a valid sealed result.
- Resume at a phase boundary restores the same state hash.
- Human records never appear in the AI board input.
- No engine golden changes.

## 7. M5: Human play UI

Goal: an intuitive manual play experience.

Tasks:

- M5-01: Play screen layout, session creation, pending turn modal.
- M5-02: Tool browser grouped by domain with availability and prerequisites.
- M5-03: `SchemaForm` and field widgets with entity pickers.
- M5-04: Batch composer with reorder, remove, dry-run, and submit.
- M5-05: Round budget bar and phase/day/reflection controls.
- M5-06: SVG farm map and field selection.
- M5-07: History panel and turn results.
- M5-08: Resume UI and lost-turn notice.
- M5-09: Practice mode badge and branching flow.
- M5-10: Command palette and raw JSON expert mode.
- M5-11: Accessibility pass for forms, dialogs, and tables.
- M5-12: Pure tests for form schema mapping, batch reducer, and map geometry.

Acceptance:

- A new player can plant, spray, scout, harvest, hire, and sell without JSON.
- An expert can reach every available tool.
- A full day can be played in the UI.
- Disabled actions explain why.

## 8. M6: Copilot, advisor, compare

Goal: the autonomy toggle and comparison tools.

Tasks:

- M6-01: `copilot-provider.ts` with proposal, approve, edit, reject, and fallback.
- M6-02: `POST /api/sessions/:id/mode` with scored-run restrictions.
- M6-03: Hybrid detection and labeling.
- M6-04: Advisor endpoint and panel, outside the run loop.
- M6-05: Proposal diff UI.
- M6-06: Compare screen with two runs, aligned charts, and labels.
- M6-07: Tests for copilot round accounting, rejection, and hybrid exclusion.
- M6-08: Documentation of autonomy labels.

Acceptance:

- Copilot cannot dispatch without approval.
- Rejection does not consume an extra round.
- Hybrid runs are excluded from both boards.
- Advisor never mutates state.

## 9. M7: Hardening and beta

Goal: a beta that is safe, documented, and pleasant.

Tasks:

- M7-01: Security negative tests from doc 07.
- M7-02: Performance checks and bundle budget.
- M7-03: Accessibility audit and fixes.
- M7-04: Error copy and empty-state polish.
- M7-05: `lat.md` updates, ADRs, README, CONTRIBUTING, CHANGELOG.
- M7-06: Manual test checklist.
- M7-07: Release notes and beta flag.
- M7-08: Optional Playwright smoke suite.

Acceptance:

- Full `bun run check` passes.
- Manual checklist complete.
- No known high-severity security finding.
- Documentation is current.

## 10. Dependency graph

```text
M0 -> M1 -> M2
      |     |
      v     v
      M3   M5
      |     ^
      v     |
      M4 ---+
            |
            v
            M6 -> M7
```

M3 and M4 can proceed in parallel after M1. M5 needs M2 and M4. M6 needs M5.

## 11. Suggested parallel workstreams

- Server engineer: M0, M1, M3, M4 server side.
- Frontend engineer: M2, M5 UI, M6 UI.
- Runner engineer: M4 provider and parity, M6 copilot.
- Reviewer/QA: security tests, manual checklist, accessibility.

## 12. Milestone exit criteria

A milestone is done when:

- its acceptance criteria pass;
- its tests are in `bun test`;
- `bun run check` passes;
- the docs in this folder are updated if a decision changed;
- no new high-severity security finding exists;
- the demo scenario for that milestone works from a clean data directory.

## 13. What to cut if time is short

Priority order:

1. Read-only dashboard (M0-M2).
2. Human manual mode with resume (M4-M5).
3. Jobs (M3).
4. Copilot (M6-01 to M6-04).
5. Compare (M6-06).
6. Advisor (M6-04).
7. Playwright (M7-08).

Do not cut security controls, board separation, or parity tests.
