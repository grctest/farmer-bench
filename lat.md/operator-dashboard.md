# Operator dashboard

The operator dashboard is a local Elysia API plus an Astro web client. The server reads benchmark artifacts through the public API; the browser talks only to `/api`.

The two projects sit outside `src/farmbench`: the server in `src/_elysia/app` and the web client in `src/_astro`. Neither changes simulation, scoring, catalogs, or golden artifacts. The server treats [[src/farmbench/index.ts]] as its only benchmark entry point.

## Server composition

[[src/_elysia/app/src/app.ts#createServerApp]] builds one Elysia instance from a [[src/_elysia/app/src/context.ts]]: security hooks, config routes, run routes, season routes, job routes, an error mapper, and optional static serving.

`farmbench serve` is parsed by [[src/_elysia/app/src/serve-args.ts#parseServeArgs]] and executed by [[src/_elysia/app/src/serve.ts#runServeCommand]]. It loads settings, verifies the data directory, loads the catalog bundle, builds the job runner, starts the listener on `127.0.0.1:4310` by default, and stops jobs and the server on `SIGINT`/`SIGTERM`. `--api-only`, `--dev`, `--token`, `--host`, `--port`, `--data-dir`, and `--no-open` are supported.

[[src/_elysia/app/src/plugins/security.ts#securityPlugin]] checks the `Host` header, rejects cross-site mutations through `Origin` and `Sec-Fetch-Site`, adds the CSP and related headers, and verifies a signed bearer JWT when `--token` is configured. `GET /api/health` and static assets remain reachable without a token.

## Protocol and errors

[[src/_elysia/app/src/protocol.ts]] is the single source of HTTP and SSE payload shapes. Every JSON envelope carries `kind` and `schemaVersion: 1`; errors carry a `requestId` and one code from a closed union.

Runtime request validation uses TypeBox schemas from the same file, including the closed job-request union and the twelve-call turn submission. [[src/_elysia/app/src/errors.ts]] maps each error code to an HTTP status, defines [[src/_elysia/app/src/errors.ts#ApiError]], and converts unknown throws into safe envelopes without stack traces. [[src/_elysia/app/src/request.ts]] enforces the JSON content type, the 1 MB body limit, single JSON parsing, and bounded query values. Request ids are attached by [[src/_elysia/app/src/ids.ts#ensureRequestId]].

## Path safety and redaction

[[src/_elysia/app/src/run-ref.ts#encodeRunRef]] and [[src/_elysia/app/src/run-ref.ts#decodeRunRef]] carry run identities as base64url JSON. Segments reject separators, dot segments, control characters, empty values, and overlong values; [[src/_elysia/app/src/run-ref.ts#assertContained]] rejects paths outside a root.

[[src/_elysia/app/src/paths.ts#resolveRunDirectory]] canonicalizes an identity through `runDirectoryPath` and re-checks containment. `listRunIdentities` and `listSeasonIds` enumerate the data directory without accepting client paths.

[[src/_elysia/app/src/redact.ts#configView]] exposes provider *configured* booleans but never key values. Manifest, score, season-attempt, leaderboard, and provenance projections drop seeds, archive paths, and unlisted provenance fields.

## Read-only evidence routes

[[src/_elysia/app/src/routes/config.ts#createConfigRoutes]] serves `/api/health`, `/api/config`, and `/api/catalog`. The catalog view reports tool and domain counts from the registry plus catalog counts and the bundle content hash.

[[src/_elysia/app/src/routes/runs.ts#createRunRoutes]] serves the runs list with filters and pagination, run detail, replay frames and single-frame state, frame diffs, timeline, report, transcript, and a read-only verification action. Run stores are opened through `inspectRun` with `readonly: true`; replay pages come from snapshot metadata, and the state view adds the engine observation plus bounded ledger and event evidence. Verification reuses `verifyRunManifest` and `verifyRunArchiveManifest`. `/api/compare` aligns two runs by day and returns NAV/cash series plus a seed-commitment match boolean without exposing either seed.

[[src/_elysia/app/src/routes/seasons.ts#createSeasonRoutes]] serves season lists and details from sealed manifests, a projected leaderboard, a projected report, the progress journal, and a progress SSE stream with stable line-index event ids. Manifest reads disable archive verification and allow unsealed legacy bundles for read-only browsing. AI season leaderboards filter out any attempt whose provider is `human`.

## Jobs and live events

[[src/_elysia/app/src/jobs/kinds.ts#buildJobCommand]] maps the closed request union to a FarmBench CLI argv array. Season jobs with an explicit season id tail `progress.jsonl` and publish attempt counts.

No shell, glob, or client path is involved; the data directory is added as an explicit flag and environment value.

[[src/_elysia/app/src/jobs/registry.ts#JobRegistry]] owns bounded job records, a 500-event ring, a 5000-line/2 MB log ring, status transitions, cancellation requests, and subscriber fan-out. [[src/_elysia/app/src/jobs/runner.ts#JobRunner]] enforces the concurrency and queue caps, spawns children with `Bun.spawn`, inherits only an allowlisted environment, pumps stdout/stderr, parses optional progress lines, and escalates cancellation from `SIGTERM` to `SIGKILL`.

[[src/_elysia/app/src/routes/jobs.ts#createJobRoutes]] exposes start, list, detail with logs, cancel, and an SSE stream that replays missed events by `Last-Event-ID`. [[src/_elysia/app/src/sse.ts#SseStream]] implements event framing, heartbeats, a replay ring, and slow-client closure.

## Human sessions and autonomy

Human play reuses the same session, dispatcher, phase clock, round budget, scoring, and managed-run persistence as a model run. The only difference is who chooses the calls for a turn.

Three additive provider-loop seams support it: [[src/farmbench/providers/session.ts#runProviderDay]] calls an optional `onTurn` hook immediately before each adapter invocation, reports dispatched batches through an optional `onBatchResult` observer, and starts the day loop from the session's current phase instead of always `morning`. Fresh runs still begin at morning, so AI behavior and golden artifacts are unchanged.

[[src/_elysia/app/src/sessions/human-provider.ts#HumanProvider]] implements `ProviderAdapter` over [[src/_elysia/app/src/sessions/turn-queue.ts#TurnQueue]]. It builds a turn context from the live session, waits for an HTTP submission, and returns the submitted calls as a provider response with zero tokens and human latency. The human path exposes only the manual autonomy mode.

[[src/_elysia/app/src/sessions/manager.ts#HumanSession]] owns one session per run identity:

- creation through `createRun` and `createManagedRun` with phase snapshots;
- driving `runProviderDay` in the background while HTTP requests resolve turns;
- provider-turn recording through the session telemetry store;
- finalization through `finishManagedRun` or `failManagedRun`, then `writeRunManifest` and `writeRunArchiveManifest`;
- a `session-meta.json` record in the run directory and a `results/human/.index/{runId}.json` wrapper for autonomy and practice labels;
- recovery of running human runs as paused, resumable sessions on server start;
- resume by reacquiring the run lock, reopening the store, restoring the latest snapshot and grid, and continuing from the current phase;
- practice branching from the latest committed snapshot into a new human run while the original stays unchanged.

The inbox is sealed into the run directory as `inbox.json` before archive creation and restored when a paused run is recovered; dismissed entry ids persist in browser storage. Tool availability comes from the public `availableTools` function rather than a server-side reimplementation. A session view carries the seed only when seed visibility is enabled, and a submitted turn resolves with the dispatcher transcript delta for that round. Evidence labels still distinguish `human`, `human-advisor`, `ai-assisted`, `hybrid`, and `ai`, but the human dashboard now offers only manual control: [[src/_elysia/app/src/protocol.ts]] accepts `mode: 'manual'` for session creation, and the play screen has no advisor or copilot selector. The AI-controlled path is the separate `/ai` cockpit and job runner. [[src/_elysia/app/src/sessions/leaderboard.ts#buildHumanLeaderboard]] builds the local human board from result cards plus the index, excluding practice records. [[src/_elysia/app/src/routes/sessions.ts#createSessionRoutes]] exposes creation, listing, detail, turn submission, advance, preview, tools, history, stop, resume, branch, and session SSE, plus `/api/human/leaderboard`.

## Web client

Astro owns file routing under [[src/_astro/src/pages]], and each page mounts one React island. The shell provides one primary sidebar navigation covering Farm, Manual, AI, Runs, Compare, and Settings, with a brand-only header and no second navbar.

Shared loading states use skeletons, and component tests run through the `web:test` script with happy-dom. Every mounted island is wrapped by a React error boundary from [[src/_astro/src/components/common/error-boundary.tsx]], and shared loading, empty, and error views live in [[src/_astro/src/components/common/states.tsx]] with a shared [[src/_astro/src/components/common/session-list.tsx]]. [[src/_astro/src/layouts/AppShell.astro]] provides the header and navigation shell. Dynamic identities travel in query parameters parsed by [[src/_astro/src/lib/route-query.ts]].

The launch page at `/` uses [[src/_astro/src/layouts/LaunchLayout.astro]] with the SVG [[src/_astro/src/components/brand/FieldDiorama.astro]] scene and the [[src/_astro/src/islands/ModeChooser.tsx]] island, which remembers the last choice and links to Guided Farm, manual human play, or the AI cockpit. The AI cockpit at `/ai` combines model configuration, live job output with a log/timeline switch, cancellation, and recent AI run decisions. The primary navigation is the three modes plus Runs, Compare, and Settings, and the former Overview, Seasons, and standalone Jobs pages are gone. The brand mark is [[src/_astro/src/components/brand/BrandMark.astro]]. The farming palette, furrow textures, and motion utilities live in [[src/_astro/src/styles/global.css]] and all motion respects `prefers-reduced-motion`.

[[src/_astro/src/api/client.ts]] wraps fetch, unwraps the envelope, maps errors to `ApiClientError`, and attaches an operator token from the URL fragment via sessionStorage. [[src/_astro/src/api/queries.ts]] holds nanoquery fetch stores keyed by filter atoms. [[src/_astro/src/hooks/use-store.ts]] binds nanostores to React through `useSyncExternalStore`, and [[src/_astro/src/hooks/use-event-stream.ts]] wraps `EventSource` for named SSE events.

Selecting a field, machine, worker, housing, or product narrows the tool browser to tools whose schema accepts that entity, with an explicit all-tools toggle. Pinned and recent tools persist in local storage. A global toast surface lives in [[src/_astro/src/components/common/toaster.tsx]], and Guided Farm shows a “Since last turn” delta card plus hides verb groups with no available actions behind an expander. The play workspace groups cards by role: farm state on the left (weather, fields, holdings, work orders), action in the center (turn, tools, staged batch), and attention or evidence on the right (advisory, alerts, deadlines, history). It keeps the evidence readable: a Weather card shows today's signal, work windows, and a seven-day seed-derived outlook; a Holdings card summarizes animals by species, machinery condition, employed workers, housing, and aggregated inventory lots with shortcuts into the matching management tools; an Inbox card collects informational output from every read-only tool, with extracted details and an expandable raw payload; alerts split into an actionable view and an all view with category chips; deadline rows group by due window and show amounts and enabling tools; and schema forms render required and common fields first while filtering or collapsing the rest. Forms apply schema defaults, expose required fields first with optional schema fields under an expander and an expert JSON escape hatch, merge `allOf` object clauses, render `oneOf`/`anyOf` as variant pickers, turn open-ended objects into key/value editors, render primitive and object arrays as repeatable or multi-select controls, and derive an `action` dropdown from a tool's described actions. Tool-specific adapters adjust fields by context, such as hiding lactation controls for non-dairy livestock and defaulting repair vendor to dealer. Optional id fields with no matching records stay editable as manual text inputs with a hint, nested object and array-of-object arguments render as sub-forms, and remaining unsupported constructs stay behind an explicit JSON editor. `buy_livestock`, `repair_machine`, and `get_herd_status` declare focused schemas (species/head/housing/lactation, machine/condition/vendor/worker/express, and herd/detail/cursor/limit) so their forms show only relevant controls. Generated provider schemas collapse alias pairs to one snake_case key, and read tools keep only identity, filter, and paging arguments. Turn contexts carry bounded machine, worker, housing, crop, product, market-price, and a universal farm-records directory (with scalar detail fields) for entity pickers, and the crew summary includes role, wage, skill, fatigue, morale, certifications, and availability, and dry-run previews surface the resulting state sections and primitive result fields such as costs.

Implemented screens:

- [[src/_astro/src/islands/RunsScreen.tsx]] and [[src/_astro/src/islands/RunDetail.tsx]]: filtered run list plus summary, replay, diff, timeline, report, and transcript tabs.
- [[src/_astro/src/islands/SettingsScreen.tsx]]: read-only server configuration and persisted display preferences.
- [[src/_astro/src/islands/CompareScreen.tsx]]: two-run aligned NAV/cash chart over `/api/compare`, with evidence labels and no combined rank.
- [[src/_astro/src/islands/GameScreen.tsx]]: Guided Farm, an intent-level human mode over the same scored session. It shows a phase-tinted farm HUD, acre-weighted SVG farmstead treemap with crop-toned plots and a selected-entity quick-action panel, a tabbed plain-language journal (turns, inbox, alerts, deadlines) with local turn history, first-week objectives, static “Today at the farm” suggestions, and an action catalog with schema-derived controls, metadata-rich entity options, target summaries, suggested seed units from acres and catalog seed rate, Auto-bind machine/operator inputs, dry-run preview, a plan queue that batches chores into one dispatcher round, an in-session Shop for seeds, inputs, animals, equipment and people, a searchable Records directory, a More Tools index covering every available tool, a Farm Office dialog with domain tabs and dedicated desks for fields, animals, equipment, people, finance, market, storage, processing, water and energy, pests, information, history and programs, record detail with live observation metrics, linked records, id mentions, an inventory-aware market board, and section-scoped actions, a crew oversight panel, field tillage work orders, worker hire/manage/train actions, seed entry at session creation, keyboard confirm, a focus-trapped action dialog, contextual action hints, a first-run onboarding dialog, a season-progress HUD, a day-recap dialog, objective completion toasts, a manual-mode escape hatch, and a developer-only call inspector. [[src/_astro/src/game/action-catalog.ts]] maps chores to tool calls, [[src/_astro/src/game/view-model.ts]] projects the turn context, [[src/_astro/src/game/language.ts]] explains result codes and persists the journal, and [[src/_astro/src/game/tutorial.ts]] tracks local objective progress.
- [[src/_astro/src/islands/PlayScreen.tsx]]: the play workspace with session creation, live turn context, field grid, holdings, weather, inbox, tool browser, schema-driven forms, staged batch with preview, phase/day/reflection advance, practice branching, history, and session SSE.

[[src/_astro/src/state/ui-state.ts]] persists theme, density, event-rail, and seed-visibility preferences.

## Verification

Server sources typecheck under [[src/_elysia/app/tsconfig.json]]. `astro check` typechecks the Astro pages and React islands, and `astro build` compiles every page into static output for the Elysia static server.

Server unit tests cover protocol validation, run-reference safety, redaction, and serve-argument parsing. Web unit tests cover query-param routing and the session reducer. The web build and `astro check` require the Astro dependencies already declared in [[src/_astro/package.json]].
