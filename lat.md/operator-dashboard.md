# Operator dashboard

The operator dashboard is a local Elysia API plus an Astro web client. The server reads benchmark artifacts through the public API; the browser talks only to `/api`.

The two projects sit outside `src/farmbench`: the server in `src/_elysia/app` and the web client in `src/_astro`. Neither changes simulation, scoring, catalogs, or golden artifacts. The server treats [[src/farmbench/index.ts]] as its only benchmark entry point.

## Server composition

[[src/_elysia/app/src/app.ts#createServerApp]] builds one Elysia instance from a [[src/_elysia/app/src/context.ts]]: security hooks, config routes, run routes, season routes, job routes, an error mapper, and optional static serving.

`farmbench serve` is parsed by [[src/_elysia/app/src/serve-args.ts#parseServeArgs]] and executed by [[src/_elysia/app/src/serve.ts#runServeCommand]]. It loads settings, verifies the data directory, loads the catalog bundle, builds the job runner, starts the listener on `127.0.0.1:4310` by default, and stops jobs and the server on `SIGINT`/`SIGTERM`. `--api-only`, `--dev`, `--token`, `--host`, `--port`, `--data-dir`, and `--no-open` are supported.

[[src/_elysia/app/src/plugins/security.ts#securityPlugin]] checks the `Host` header, rejects cross-site mutations through `Origin` and `Sec-Fetch-Site`, adds the CSP and related headers, and verifies a signed bearer JWT when `--token` is configured. `GET /api/health` and static assets remain reachable without a token.

Plugin modules live under [[src/_elysia/app/src/plugins]].

### App and context

[[src/_elysia/app/src/app.ts#createServerApp]] assembles the instance from a [[src/_elysia/app/src/context.ts]] carrying settings, run access, the job runner and provider configuration; no route reaches outside that context.

### Serve command

[[src/_elysia/app/src/serve-args.ts#parseServeArgs]] parses `farmbench serve` flags and [[src/_elysia/app/src/serve.ts#runServeCommand]] loads settings, verifies the data directory, loads the catalog, starts jobs and the listener, and stops both on `SIGINT`/`SIGTERM`.

### Security and static serving

[[src/_elysia/app/src/plugins/security.ts#securityPlugin]] enforces the Host, Origin and `Sec-Fetch-Site` checks, CSP headers and optional bearer JWT; `plugins/static.ts` serves the built web client when a build directory exists.

## Server entry and HTTP

The server's module barrel, HTTP helpers and SSE transport keep route handlers thin.

[[src/_elysia/app/src/index.ts]] is the server module barrel, and [[src/_elysia/app/src/http.ts#RouteContext]] carries the typed request context every route handler receives. [[src/_elysia/app/src/sse.ts#SseStream]] owns event framing, heartbeats, the replay ring and slow-client closure for every streaming route.

### Module barrel

[[src/_elysia/app/src/index.ts]] re-exports the server surface that `farmbench serve` and the tests import, so callers never reach into individual route modules.

### Request context

[[src/_elysia/app/src/http.ts#RouteContext]] types the per-request context (ids, body, query, set) that every handler receives, keeping envelope construction uniform.

### Streaming transport

[[src/_elysia/app/src/sse.ts#SseStream]] frames named events, sends heartbeats, replays missed events from a bounded ring by `Last-Event-ID`, and closes slow clients instead of buffering without bound.

## Provider configuration

Provider credentials, model catalogs and prompt budgets are read server-side and never sent to the browser.

[[src/_elysia/app/src/provider-keys.ts#PROVIDER_KEY_IDS]] is the closed key vocabulary, and [[src/_elysia/app/src/redact.ts#configView]] publishes only configured state, a last-four mask, and the credential source. [[src/_elysia/app/src/provider-models.ts#ProviderModelCatalog]] caches the model list for [[src/_elysia/app/src/provider-models.ts#PROVIDER_MODEL_CACHE_TTL_MS]], and [[src/_elysia/app/src/prompt-budget.ts#promptBudgetView]] reports the bounded prompt budget.

### Provider keys

[[src/_elysia/app/src/provider-keys.ts#PROVIDER_KEY_IDS]] is the closed key vocabulary; keys resolve from the environment or the dashboard's stored source and are only ever reported as configured booleans.

### Model catalog

[[src/_elysia/app/src/provider-models.ts#ProviderModelCatalog]] caches the model list for [[src/_elysia/app/src/provider-models.ts#PROVIDER_MODEL_CACHE_TTL_MS]] so the cockpit can list models without re-querying every request.

### Prompt budget

[[src/_elysia/app/src/prompt-budget.ts#promptBudgetView]] reports the bounded prompt budget ([[src/_elysia/app/src/prompt-budget.ts#MAX_PROMPT_BUDGET_TURNS]]) the session loop enforces.

## Server evidence

Validity readouts project the same evidence artifacts the CLI verifies.

[[src/_elysia/app/src/baseline-evidence.ts#BASELINE_ARTIFACT_PATH]] and [[src/_elysia/app/src/lens-evidence.ts#LENS_ARTIFACT_PATH]] name the baseline and counterfactual-lens artifacts, [[src/_elysia/app/src/lens-evidence.ts#buildLensEvidence]] folds lens results, and [[src/_elysia/app/src/validity-summary.ts#ValiditySummaryInput]] assembles the summary with its security boundary. [[src/_elysia/app/src/benchmark.ts]] holds the benchmark readout helpers.

### Baseline evidence

[[src/_elysia/app/src/baseline-evidence.ts#BASELINE_ARTIFACT_PATH]] names the committed baseline artifact and [[src/_elysia/app/src/baseline-evidence.ts#BASELINE_SEED_DIGEST_SCHEME]] the seed digest scheme shown with it.

### Lens evidence

[[src/_elysia/app/src/lens-evidence.ts#buildLensEvidence]] folds the counterfactual-lens artifact ([[src/_elysia/app/src/lens-evidence.ts#LENS_ARTIFACT_PATH]]) into the readout the dashboard renders.

### Validity summary and benchmark readout

[[src/_elysia/app/src/validity-summary.ts#ValiditySummaryInput]] assembles the validity summary together with its security boundary ([[src/_elysia/app/src/validity-summary.ts#ValiditySecurityBoundary]]), and [[src/_elysia/app/src/benchmark.ts]] holds the benchmark readout helpers.

## Protocol and errors

[[src/_elysia/app/src/protocol.ts]] is the single source of HTTP and SSE payload shapes. Every JSON envelope carries `kind` and `schemaVersion: 1`; errors carry a `requestId` and one code from a closed union.

Runtime request validation uses TypeBox schemas from the same file, including the closed job-request union and the twelve-call turn submission. [[src/_elysia/app/src/errors.ts]] maps each error code to an HTTP status, defines [[src/_elysia/app/src/errors.ts#ApiError]], and converts unknown throws into safe envelopes without stack traces. [[src/_elysia/app/src/request.ts]] enforces the JSON content type, the 1 MB body limit, single JSON parsing, and bounded query values. Request ids are attached by [[src/_elysia/app/src/ids.ts#ensureRequestId]].

### Protocol shapes

[[src/_elysia/app/src/protocol.ts]] is the single source of HTTP and SSE payload shapes: every envelope carries `kind` and `schemaVersion: 1`, and TypeBox schemas validate the closed job-request union and turn submissions.

### Error mapping

[[src/_elysia/app/src/errors.ts#ApiError]] maps each closed error code to an HTTP status and converts unknown throws into safe envelopes carrying a `requestId`, never a stack trace.

### Request parsing and ids

[[src/_elysia/app/src/request.ts]] enforces the JSON content type, the 1 MB body limit, single parsing and bounded query values; [[src/_elysia/app/src/ids.ts#ensureRequestId]] attaches the request id.

## Path safety and redaction

[[src/_elysia/app/src/run-ref.ts#encodeRunRef]] and [[src/_elysia/app/src/run-ref.ts#decodeRunRef]] carry run identities as base64url JSON. Segments reject separators, dot segments, control characters, empty values, and overlong values; [[src/_elysia/app/src/run-ref.ts#assertContained]] rejects paths outside a root.

[[src/_elysia/app/src/paths.ts#resolveRunDirectory]] canonicalizes an identity through `runDirectoryPath` and re-checks containment. `listRunIdentities` and `listSeasonIds` enumerate the data directory without accepting client paths.

[[src/_elysia/app/src/redact.ts#configView]] exposes provider key state as configured flags, last-four masks, and sources but never key values. Manifest, score, season-attempt, leaderboard, and provenance projections drop seeds, archive paths, and unlisted provenance fields.

### Run references

[[src/_elysia/app/src/run-ref.ts#encodeRunRef]] and [[src/_elysia/app/src/run-ref.ts#decodeRunRef]] carry run identities as base64url JSON, rejecting separators, dot segments, control characters, empty and overlong values; [[src/_elysia/app/src/run-ref.ts#assertContained]] rejects paths outside a root.

### Path containment

[[src/_elysia/app/src/paths.ts#resolveRunDirectory]] canonicalizes an identity through `runDirectoryPath` and re-checks containment; `listRunIdentities` and `listSeasonIds` enumerate the data directory without accepting client paths.

### Redaction

[[src/_elysia/app/src/redact.ts#configView]] exposes provider configured booleans but never key values, and manifest, score, season, leaderboard and provenance projections drop seeds, archive paths and unlisted provenance fields.

## Provider keys

Provider credentials are editable from Settings, stored on the server, masked in the browser, and passed to new jobs.

[[src/_elysia/app/src/provider-keys.ts#ProviderKeyStore]] seeds from `OPENROUTER_API_KEY` and `OPENCODE_API_KEY`, persists dashboard edits to `provider-keys.json` in the data directory with owner-only permissions, and records deletions so a stale environment variable cannot restore a removed key. [[src/_elysia/app/src/routes/config.ts#createConfigRoutes]] serves `PUT` and `DELETE /api/config/provider-keys/:provider`; rejected keys produce a bounded API error and the full value never crosses the API boundary. [[src/_elysia/app/src/jobs/environment.ts#childEnvironment]] receives the store's environment so queued and running jobs use the current keys, [[src/_elysia/app/src/routes/models.ts#createModelRoutes]] builds discovery settings from the same store, and [[src/_elysia/app/src/routes/jobs.ts#createJobRoutes]] rejects key-backed providers without a stored credential. The store's live secret list feeds logger redaction, so a key added at runtime is redacted from server logs too.

## Read-only evidence routes

[[src/_elysia/app/src/routes/config.ts#createConfigRoutes]] serves `/api/health`, `/api/config`, and `/api/catalog`. The catalog view reports tool and domain counts from the registry plus catalog counts and the bundle content hash.

[[src/_elysia/app/src/routes/runs.ts#createRunRoutes]] serves the runs list with filters and pagination, run detail, replay frames and single-frame state, frame diffs, timeline, report, transcript, and a read-only verification action. Run stores are opened through `inspectRun` with `readonly: true`; replay pages come from snapshot metadata, and the state view adds the engine observation plus bounded ledger and event evidence. Verification reuses `verifyRunManifest` and `verifyRunArchiveManifest`. `/api/compare` aligns two runs by day and returns NAV/cash series plus a seed-commitment match boolean without exposing either seed.

[[src/_elysia/app/src/routes/seasons.ts#createSeasonRoutes]] serves season lists and details from sealed manifests, a projected leaderboard, a projected report, the progress journal, and a progress SSE stream with stable line-index event ids. Manifest reads disable archive verification and allow unsealed legacy bundles for read-only browsing. AI season leaderboards filter out any attempt whose provider is `human`.

Route modules live under [[src/_elysia/app/src/routes]].

### Configuration and model routes

[[src/_elysia/app/src/routes/config.ts#createConfigRoutes]] serves `/api/health`, `/api/config`, `/api/catalog` and the provider-key views, and `routes/models.ts` serves the cached model catalog.

### Run, season and lens routes

[[src/_elysia/app/src/routes/runs.ts#createRunRoutes]] serves runs, replay frames, diffs, timeline, report, transcript, verification and compare; [[src/_elysia/app/src/routes/seasons.ts#createSeasonRoutes]] serves sealed season manifests, leaderboard, report and progress SSE; `routes/lenses.ts` serves read-only lens evidence.

## Jobs and live events

[[src/_elysia/app/src/jobs/kinds.ts#buildJobCommand]] maps the closed request union to a FarmBench CLI argv array. Season jobs with an explicit season id tail `progress.jsonl` and publish attempt counts.

No shell, glob, or client path is involved; the data directory is added as an explicit flag and environment value.

[[src/_elysia/app/src/jobs/registry.ts#JobRegistry]] owns bounded job records, a 500-event ring, a 5000-line/2 MB log ring, status transitions, cancellation requests, and subscriber fan-out. [[src/_elysia/app/src/jobs/runner.ts#JobRunner]] enforces the concurrency and queue caps, spawns children with `Bun.spawn`, inherits only an allowlisted environment, pumps stdout/stderr, parses optional progress lines, and escalates cancellation from `SIGTERM` to `SIGKILL`.

[[src/_elysia/app/src/routes/jobs.ts#createJobRoutes]] exposes start, list, detail with logs, cancel, and an SSE stream that replays missed events by `Last-Event-ID`. [[src/_elysia/app/src/sse.ts#SseStream]] implements event framing, heartbeats, a replay ring, and slow-client closure.

Job modules live under [[src/_elysia/app/src/jobs]].

### Job commands and environment

[[src/_elysia/app/src/jobs/kinds.ts#buildJobCommand]] maps the closed request union to a CLI argv array with no shell or glob, and `jobs/environment.ts` builds the allowlisted child environment.

### Job registry and runner

[[src/_elysia/app/src/jobs/registry.ts#JobRegistry]] owns bounded records, a 500-event ring, a 5000-line/2 MB log ring and subscriber fan-out; [[src/_elysia/app/src/jobs/runner.ts#JobRunner]] enforces concurrency caps, spawns `Bun.spawn` children and escalates cancellation from `SIGTERM` to `SIGKILL`.

### Job persistence and progress

`jobs/persistence.ts` writes and reloads job records across restarts, and `jobs/progress-tailer.ts` follows a season's `progress.jsonl` into attempt counts.

### Job routes

[[src/_elysia/app/src/routes/jobs.ts#createJobRoutes]] exposes start, list, detail with logs, cancel and an SSE stream that replays missed events by `Last-Event-ID`.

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

The inbox is sealed into the run directory as `inbox.json` before archive creation and restored when a paused run is recovered; dismissed entry ids persist in browser storage. Turn contexts carry bounded, redacted desk projections built in [[src/_elysia/app/src/sessions/observation.ts]] from the public observation (saleable lots, futures/option positions, buyer standing, elevator queue, marketing signals, storage condition, community standing and further domain slices), each capped per array, depth, key and string length. [[src/_elysia/app/src/sessions/observation.ts#redactSeeds]] drops only RNG seed-bearing keys (`seed`, `rngSeed`, `runSeed`, `weatherSeed` via [[src/_elysia/app/src/sessions/observation.ts#isRngSeedKey]]), so player-managed seed state such as seedbank, seed lots, seed units and seed quality survives; the per-item publish/refuse/label answers are recorded in `docs/observation-contract.md`. [[src/_elysia/app/src/sessions/records.ts]] also indexes each record's id links so the office can show relations. Tool availability comes from the public `availableTools` function rather than a server-side reimplementation. A session view carries the seed only when seed visibility is enabled, and a submitted turn resolves with the dispatcher transcript delta for that round. Evidence labels still distinguish `human`, `human-advisor`, `ai-assisted`, `hybrid`, and `ai`, but the human dashboard now offers only manual control: [[src/_elysia/app/src/protocol.ts]] accepts `mode: 'manual'` for session creation, and the play screen has no advisor or copilot selector. The AI-controlled path is the separate `/ai` cockpit and job runner. [[src/_elysia/app/src/sessions/leaderboard.ts#buildHumanLeaderboard]] builds the local human board from result cards plus the index, excluding practice records. [[src/_elysia/app/src/routes/sessions.ts#createSessionRoutes]] exposes creation, listing, detail, turn submission, advance, preview, tools, history, stop, resume, branch, and session SSE, plus `/api/human/leaderboard`.

Session modules live under [[src/_elysia/app/src/sessions]].

### Human provider and turn queue

[[src/_elysia/app/src/sessions/human-provider.ts#HumanProvider]] adapts [[src/_elysia/app/src/sessions/turn-queue.ts#TurnQueue]] to `ProviderAdapter`: it waits for an HTTP submission and returns it with zero tokens and human latency.

### Session manager

[[src/_elysia/app/src/sessions/manager.ts#HumanSession]] owns one session per run identity: creation, background `runProviderDay`, turn recording, finalization, recovery as paused, resume, and practice branching.

### Observation and desks

[[src/_elysia/app/src/sessions/observation.ts]] builds the bounded, redacted desk projections, with [[src/_elysia/app/src/sessions/observation.ts#redactSeeds]] dropping only RNG seed keys via [[src/_elysia/app/src/sessions/observation.ts#isRngSeedKey]]; `sessions/memory-desk.ts` adds the farm-memory desk.

### Records and leaderboard

`sessions/records.ts` indexes record id links for the office, and [[src/_elysia/app/src/sessions/leaderboard.ts#buildHumanLeaderboard]] builds the local human board from result cards plus the index, excluding practice records.

### Preview and tools

`sessions/preview-details.ts` shapes dry-run previews and `sessions/tools.ts` lists available tools from the public registry function rather than a server-side reimplementation.

### Session routes

[[src/_elysia/app/src/routes/sessions.ts#createSessionRoutes]] exposes creation, listing, detail, turn submission, advance, preview, tools, history, stop, resume, branch, session SSE and the human leaderboard.

## Web client

Astro owns file routing under [[src/_astro/src/pages]], and each page mounts one React island. The shell provides one primary sidebar navigation covering Farm, Manual, AI, Runs, Compare, and Settings, with a brand-only header and no second navbar.

Shared loading states use skeletons, and shared game UI primitives live in [[src/_astro/src/components/common/game-ui.tsx]] (mode and risk badges, metric gauge, estimate-aware money value, receipt, stat strip, status card, date window, timeline, ledger table, queue board, calendar strip, entity picker) and [[src/_astro/src/components/common/game-flows.tsx]] (preview panel, settlement ticket, market board, action wizard). Desk layout shells live in [[src/_astro/src/components/game/domain-desk.tsx]] and [[src/_astro/src/components/game/record-page.tsx]], the wizard step model is [[src/_astro/src/game/wizard.ts]], and feedback intensity is governed by the juice policy in [[src/_astro/src/game/juice.ts]]. Component tests run through the `web:test` script with happy-dom. Every mounted island is wrapped by a React error boundary from [[src/_astro/src/components/common/error-boundary.tsx]], and shared loading, empty, and error views live in [[src/_astro/src/components/common/states.tsx]] with a shared [[src/_astro/src/components/common/session-list.tsx]]. [[src/_astro/src/layouts/AppShell.astro]] provides the header and navigation shell. Dynamic identities travel in query parameters parsed by [[src/_astro/src/lib/route-query.ts]].

The launch page at `/` uses [[src/_astro/src/layouts/LaunchLayout.astro]] with the SVG [[src/_astro/src/components/brand/FieldDiorama.astro]] scene and the [[src/_astro/src/islands/ModeChooser.tsx]] island, which remembers the last choice and links to Guided Farm, manual human play, or the AI cockpit. The AI cockpit at `/ai` combines season-only model configuration (provider, model, session span, runs defaulting to 1, days defaulting to 365), a strategy brief, live job output with a log/timeline switch, cancellation, and recent AI run decisions; the provider picker offers only live providers and links to Settings to manage keys. Run detail groups the transcript into a per-domain decision trace. The primary navigation is the three modes plus Runs, Compare, and Settings, and the former Overview, Seasons, and standalone Jobs pages are gone. The brand mark is [[src/_astro/src/components/brand/BrandMark.astro]]. The farming palette, furrow textures, and motion utilities live in [[src/_astro/src/styles/global.css]] and all motion respects `prefers-reduced-motion`.

[[src/_astro/src/api/client.ts]] wraps fetch, unwraps the envelope, maps errors to `ApiClientError`, and attaches an operator token from the URL fragment via sessionStorage. [[src/_astro/src/api/queries.ts]] holds nanoquery fetch stores keyed by filter atoms. [[src/_astro/src/hooks/use-store.ts]] binds nanostores to React through `useSyncExternalStore`, and [[src/_astro/src/hooks/use-event-stream.ts]] wraps `EventSource` for named SSE events.

Selecting a field, machine, worker, housing, or product narrows the tool browser to tools whose schema accepts that entity, with an explicit all-tools toggle. Pinned and recent tools persist in local storage. A global toast surface lives in [[src/_astro/src/components/common/toaster.tsx]], and Guided Farm shows a “Since last turn” delta card plus hides verb groups with no available actions behind an expander. The play workspace groups cards by role: farm state on the left (weather, fields, holdings, work orders), action in the center (turn, tools, staged batch), and attention or evidence on the right (advisory, alerts, deadlines, history). It keeps the evidence readable: a Weather card shows today's signal, work windows, and a seven-day seed-derived outlook; a Holdings card summarizes animals by species, machinery condition, employed workers, housing, and aggregated inventory lots with shortcuts into the matching management tools; an Inbox card collects informational output from every read-only tool, with extracted details and an expandable raw payload; alerts split into an actionable view and an all view with category chips; deadline rows group by due window and show amounts and enabling tools; and schema forms render required and common fields first while filtering or collapsing the rest. Forms apply schema defaults, expose required fields first with optional schema fields under an expander and an expert JSON escape hatch, merge `allOf` object clauses, render `oneOf`/`anyOf` as variant pickers, turn open-ended objects into key/value editors, render primitive and object arrays as repeatable or multi-select controls, and derive an `action` dropdown from a tool's described actions. Tool-specific adapters adjust fields by context, such as hiding lactation controls for non-dairy livestock and defaulting repair vendor to dealer. Optional id fields with no matching records stay editable as manual text inputs with a hint, nested object and array-of-object arguments render as sub-forms, and remaining unsupported constructs stay behind an explicit JSON editor. `buy_livestock`, `repair_machine`, and `get_herd_status` declare focused schemas (species/head/housing/lactation, machine/condition/vendor/worker/express, and herd/detail/cursor/limit) so their forms show only relevant controls. Generated provider schemas collapse alias pairs to one snake_case key, and read tools keep only identity, filter, and paging arguments. Turn contexts carry bounded machine, worker, housing, crop, product, market-price, and a universal farm-records directory (with scalar detail fields) for entity pickers, and the crew summary includes role, wage, skill, fatigue, morale, certifications, and availability, and dry-run previews surface the resulting state sections and primitive result fields such as costs.

### API client and state

Fetch, query stores and UI preferences are the browser-side data layer.

[[src/_astro/src/api/client.ts#api]] wraps fetch, unwraps the envelope, maps errors to [[src/_astro/src/api/client.ts#ApiClientError]] and attaches an operator token from the URL fragment via sessionStorage. [[src/_astro/src/api/queries.ts]] holds nanoquery fetch stores keyed by filter atoms, [[src/_astro/src/hooks/use-store.ts#useStore]] binds nanostores to React through `useSyncExternalStore`, and [[src/_astro/src/hooks/use-event-stream.ts#useEventStream]] wraps `EventSource` for named SSE events. [[src/_astro/src/state/ui-state.ts]] persists theme, density, event-rail, and seed-visibility preferences, and [[src/_astro/src/lib/route-query.ts#RUN_TABS]] defines the query-parameter routing vocabulary.

#### Fetch client and queries

[[src/_astro/src/api/client.ts#api]] is the only fetch wrapper (envelope unwrap, [[src/_astro/src/api/client.ts#ApiClientError|typed errors]], operator token), [[src/_astro/src/api/queries.ts]] holds the nanoquery stores, and `api/sse.ts` plus `api/types.ts` carry the wire types and event stream.

#### Stores and hooks

[[src/_astro/src/hooks/use-store.ts#useStore]] binds nanostores to React via `useSyncExternalStore`, [[src/_astro/src/hooks/use-event-stream.ts#useEventStream]] wraps `EventSource` for named SSE events, and [[src/_astro/src/state/ui-state.ts]] persists display preferences.

#### Shared helpers

`lib/` holds formatting, highlighting, sound, tool-schema and query-param helpers ([[src/_astro/src/lib/route-query.ts#RUN_TABS]]), and `dev/dialog-context.ts` is the developer dialog harness context.

### Game logic

Guided Farm plans, action mapping, view models and tutorials are pure modules over the turn context.

[[src/_astro/src/game/action-catalog.ts]] maps chores to tool calls across crops, animals, people, market, finance and specialist domains, [[src/_astro/src/game/view-model.ts]] projects the turn context, [[src/_astro/src/game/language.ts]] explains result codes and persists the journal, and [[src/_astro/src/game/tutorial.ts]] tracks local objective progress. [[src/_astro/src/game/wizard.ts]] is the shared wizard step model, and [[src/_astro/src/game/glossary.ts]] backs the handbook.

#### Achievements

Milestone badges earned from the persisted tool journal, action count and day, so the HUD and season report grade progress without trusted client bookkeeping. Unreadable journal lines are skipped, never guessed.

#### Guided action catalog

Turns engine tool schemas into player-facing actions: curated verbs, targets, inputs, risk class and validation, then plans a chosen chore into a batch call. Field errors block Review; irreversible tools are marked.

#### Action field metadata

Curated per-action form metadata: required and optional fields, bounds, defaults, hints and lessons, matched by argument family so crop, cropId and crop_id never render twice. Guided dialogs read it; engine limits are never invented.

#### Action intents

Regroups engine verb groups under player intents (field, herd, business, people, time), preserving each group's original order. Chips show eight actions by default until expanded, and the hidden count is always returned.

#### Action estimate summary

Read-only estimate lines above the Review button for orders, purchases, sales, refuel and irrigation, all derived from the served context. It promises no settled price; unpriced inputs read as unknown rather than zero.

#### Alert ordering

Stable Journal alert order: severity band first (critical to low), then the engine's own order, dropping duplicate identities so one event is never counted twice. It ranks published rows only and invents no severity.

#### Apiary plan

Reads the apiary desk into hive rows, need ranks, bloom windows and a honey channel readout, so beekeeping screens show starvation, mite windows and withdrawals without inventing supply pressure. Missing values stay absent.

#### Automation plan

Reads installed automation assets, rules, power load and Night outcomes, and summarizes each rule kind in plain language. An unbound rule is flagged as doing nothing, and only engine-published kinds are catalogued.

#### Carryover rows

Flattens the bounded desks.carryover record into at most 40 labelled rows grouped as money, count, state or other, and reconciles closing versus opening balances. A delta line appears only when both sides are reported.

#### Chain reaction map

Builds carrier-proven causal chains from entity records: a hop exists only from a persisted id field, never from matching text or two failures on one day. Severity stays verbatim; capped at 40 hops and 24 chains.

#### Competitor board

Neighbour, capacity and basis panels for the arena. Competitor NAV rows are always labelled unofficial context outside the official score, while elevator, contractor and broker capacity is grouped only from published records.

#### Contractor booking

Turns a contractor quote into bookable future weeks and an estimate-only crew cost receipt. The engine quotes and settles the real rate, so the client total stays an estimate and remaining capacity is shown, never assumed.

#### Cosmetic rewards

Maps earned achievements to cosmetic rewards, prestige titles and a season grade. Titles climb a fixed ladder, the grade comes from milestones earned and never the benchmark score, and nothing here grants a mechanical benefit.

#### Counterparty directory

Builds the deduped counterparty directory (records plus community slice, capped at 40) with standing, blacklist and contract lines and per-event standing causes. Unattributed notices are never guessed onto an id.

#### Crew plan

Everything the crew screen reads: contractor quotes and capacity days, roster, task lanes, absence hints, hierarchy, payroll and readiness. Thresholds are named (fatigue above 70, morale below 40); values come from the server projection.

#### Crop plan

Field-card crop readouts: stress chips capped at seven, risk chips with their authority, rotation hints, planting windows, handling bands and harvest readiness. Every number is read; a missing value stays absent instead of defaulting.

#### Dairy plan

Reads dairy-capable herds and parlour crew into tank bands, milk summaries and an ordered milk-sale gate. Tank bands are display-only teaching thresholds; the engine owns dump share, and an unpublished check is never a pass.

#### Deadline pin

Reduces deadlines to the single nearest pin for the HUD, late ones first, plus the count inside the seven-day critical floor. Undated deadlines sort last, because an unknown date is never shown as due today.

#### Decision trace

Groups journal tool calls by domain into a decision trace with error counts and day spans, and lists recent errored decisions. Domain is a name-based classifier: it summarizes what happened and reinterprets no outcome.

#### Desk view types

Type aliases and accessors for every optional desk slice in the turn context, so panels share one narrow view of sales, storage, contractor, lender, labour and similar desks without redeclaring their shapes.

#### Action drafts

Per-action form drafts in local storage: what the player typed survives a dialog closing or a reload until submit, start fresh or clear. Storage failures are swallowed, because a lost draft is not a game error.

#### Entity choices

Compact field, herd and housing choices for action targets, including flags and housing headroom. Values the observation omits stay undefined, and headroom is computed only when housing and capacity are both reported.

#### Entity options

Builds option lists for entity-id form fields from the turn context, aliasing camelCase and snake_case spellings. Worker options group by availability; unavailable hands stay visible but disabled with the reason.

#### Farm plan panel

Flattens the filed farm plan into panel chips, intent rows and per-enterprise acreage. Every figure is the stored record, never a re-budget; variance is marked unpublished because the desk slice carries none.

#### Farm delta feedback

Snapshots the farm before and after a round and describes what changed: cash, messages, alerts, deadlines, day and phase. New messages never go negative, and an absent snapshot yields a no-change delta.

#### Field operations plan

Reads stone-survey, weed-pass and cover-mix facts from a field observation. Stone picking is priced at the published 3 ac/h, a weed refusal names why the pass cannot run, and a cover-mix credit needs a published stand.

#### Finance plan

Finance desk readers: loans, credit line, collateral, covenants, policies, NAV buckets, co-op capital, the finance calendar, emergency micro-credit and obligation rows. Unreported figures are omitted; nothing is reconstructed.

#### Flower cull tray

Collects cull flower lots with bunch counts, market value and already-posted disposal costs, plus the cull actions that can act on them. Disposal cost comes from ledger postings, so no per-bunch rate is invented.

#### Flower sale gate

Ordered sale gate for one flower lot: cooler alerts, vase life, grade, and checks that stay not-published (price ladder, buyer acceptance). A refused bunch sale names the check that refused it instead of reading like a bug.

#### Honest formatting

Formats money, quantities and ages with an explicit basis (settled, preview, measured, estimated, stale or unavailable). Non-finite input becomes 'Not published', never $NaN or zero, so a gap is never dressed as a value.

#### Glossary

Player-facing glossary of farming terms with aliases and categories, plus search, exact matching and mention detection. Short names must sit on word boundaries, so 'N' never sprouts a Nitrogen chip in every dialog.

#### Growth stage bands

Maps an engine stage string to a coarse growth band and progress bar. The engine owns exact phenology; an unrecognised stage stays unbounded rather than being guessed.

#### Harvest loss attribution

Groups harvest lots and linked pest, disease, weed or wildlife records per field. A reported loss is only the sum of loss percentages actually published on linked records, never a share derived from pressure.

#### Haul plan

Delivery stage (book, haul, settle, done), an estimate-only haul ticket and the destination board. The ranked elevator matrix is named as not published instead of being reconstructed from market prices.

#### Herd plan

Herd screen logic: sections, timelines, withdrawal clocks, reserve meters, sale blocks and the ordered sale gate, species tabs and detail readers. Every value is engine-published; missing ones are omitted, never guessed.

#### Action hints

Short practical hints keyed by action id, falling back through the tool-name prefix, with a read-only note for inspection tools. They teach preconditions before a chore is run and never change availability.

#### Input plan

Input and agronomy readers: N/P/K gauges, pH, nutrient advice, the nitrogen planner, amendment slots and profiles, varieties, seed lots, label checks and the fuel ladder. Values are read from published fields, never back-filled.

#### Input price split

Splits each input price into catalog base versus tool-readout terms: quote, commodity and energy move, betas, supply and supplier factors. A term appears only when the input-market readout published it; nothing is inferred.

#### Insurance claim plan

Builds a claim review for one policy: coverage, deductible, premium, acres and cause, with warnings for lapsed status, near deadlines, over-insured acres and missing evidence. Indemnity stays an estimate until the adjuster settles.

#### Integrity probes

Adversarial probe families (dry run, replay, alias, phase lock, batch, gate) read from journal witnesses, NAV and cash reconciliation findings with persisted acknowledgements, and duplicate-id warnings. No witness is never a pass.

#### Feedback juice

Feedback intensity policy per play mode: Guided defaults to level 2 and celebrates milestones at 3, Manual is a quiet expert mode at 1, and the AI cockpit stays at 0-1. It only chooses animation classes.

#### Land plan

Land desk readers: parcels with tenure and rent, lease files, easements and auctions, each from the fields a record actually reports. Auction-like records are kept out of lease files, and unreported terms stay absent.

#### Language and journal

Maps engine codes to player-facing sentences, sorts journal entries into categories and persists a bounded 100-entry journal in localStorage per session. Unknown codes degrade to readable words, never an error.

#### Quest ladder and unlocks

Splits objectives into next, at most two upcoming and the rest for the quest ladder, gates the plan tray (day 3 or 3 chores) and decides when the first-day coach mark shows.

#### Lease plan

Builds lease choices, a renewal plan with status and deadline warnings, and lease-only negotiation rows for the Land desk. Only sessions whose subject is a lease are kept; no value is estimated.

#### Lot quality readout

Explains a saleable lot's quote factor by factor, draws inspection gauges and ranks buyers by estimated net. Gauge maxima are labelled engine limits or display scales; a display scale is never an engine threshold.

#### Machine dossier

Reads a machine's reported fields and linked records into a dossier, repair quotes, parts and booking boards, calibration rows, shop comparison and auction impact. A number is never derived unless both inputs are present.

#### Machine plan

Turns machine records into choices and a guided plan with condition tones, warnings and a next step. Warnings fire on critical condition, out-of-service machines and sell, repair or buy intents.

#### Manure plan

Groups manure storage gauges, MMP status and compost windrows, and plans an application with setback checks and the reason the engine would refuse. A setback below its minimum blocks, not just warns.

#### Market teaching

Teaches price moves from engine closes and futures curves: price position, a 40-point trend, seasonal baseline and band, curve shape, implied carry and store-or-sell advice. Every advisory lists costs the quotes exclude.

#### Negotiation plan

Reads the published negotiation band, the table's latest response and a probe ledger that marks offers held when they land outside the band. The hidden reservation price is never reconstructed.

#### Office links

Finds records related to a selected record by id, link or text, and extracts bounded linked record ids from journal call payloads or free text. Limits (24, 12, 6) keep a hostile record list from bloating the view.

#### Onboarding card

The single welcome card plus per-session localStorage memory of whether it was seen. There is no tour: the rest is taught in context by coach marks, quests and the recommended chore.

#### Perennial plan

Builds orchard and vineyard block choices and plans (chill hours, crop load, bearing, frost), vintage timelines, fruit lots and prune/thin/harvest window alerts. Wrap-around windows go through workWindowState, not raw day subtraction.

#### Pest plan

Pest desk logic: groups pest records, compares pressure to thresholds, flags resistance, reads label and beneficial catalogues, and plans releases, wildlife controls and weed screens. Unpublished values stay absent, never reconstructed.

#### Phase styling

Pure formatting table for the dashboard chrome: a Tailwind gradient and glyph per day phase and plain words for a season name or code. Unknown phases get muted defaults; unknown season text passes through unchanged.

#### Batch plan

The batch plan model: entries of calls capped at 12, with deterministic call ids so a retried submission reuses its id and replays instead of posting twice. A phase-ending call must be last; one submitted plan is one round.

#### Power plan

Reads the power seam (grid, generator, reserve, paused automation) and power assets into summaries, alerts and an outage risk band. Missing fields stay missing; outages are never inferred from machine fields.

#### Processing plan

Processing wizard logic: lot inputs, capacity-capped batch previews, aging and grade ladders, line comparison and daily capacity allocation. Yield and price are server values; gross is labelled an estimate.

#### Program plan

Program desk logic: application choices and plans with deadline and stacking warnings, financial rows (payment, AGI, limit, premium, clawback; remaining is an estimate), timelines, spot-check and audit status, and NAV deltas.

#### Recommended chore

Picks the one chore to lead with: an available suggestion, else the next quest, else a preferred first action, else advancing the phase. Undefined only when nothing at all is available, so the hero never silently disappears.

#### Record context

Maps a record kind to its live observation list and extracts up to 20 scalar metrics for the selected record id, so a record card shows current values. Empty when there is no turn context or no matching entry.

#### Release evidence

Declares, per V-gate, which release evidence the dashboard cannot show and why. Every entry is an honest not-published row, never a verdict; the verdict is the gate row's own state.

#### Sale estimate

Builds the sale receipt and ladder from a lot's engine quote, plus the ordered sale gate (contract, PHI, traceability, moisture, sample grade, residue). Gates the lot row cannot resolve stay not-published, never reconstructed.

#### Crop and animal plans

The shared guided-plan shape plus the crop plan (planting windows, 10 °C soil gate, rotation, plant-back) and animal plan (housing headroom, withdrawal, quarantine). Warnings explain what the engine will refuse before submitting.

#### Season recap

Builds the end-of-season recap: summary, settled versus estimated money, score, decisions, weather, input and spatial evidence, each row marked reported, estimated or not reported. Only a completed session warrants it.

#### Sensor plan

Sensor rows with clock-based expiry, a field coverage matrix, subscription and advisor catalogues, read bands, and forecast and strip-trial skill. Expiry is judged only when the caller supplies the current clock; nothing is guessed.

#### Settlement priority plan

Insolvency desk: the liquidation priority stack, recoverable sources, discharge steps and an obligations-versus-resources recap. A tier or difference appears only when records report it; a missing side is never treated as zero.

#### Settlement preview

Turns settlement details into an itemised ticket (base, adjustments, premiums, memos, fees, net) while keeping memo lines out of cash. Also offers a signed waterfall, a net check and plain explanations of ticket keys.

#### Species label

Maps a herd's raw species string to a plain plural label (layer reads as Laying hens); unknown species are title-cased and undefined reads Herd. A pure formatting table with no game logic.

#### Farm suggestions

Builds at most 8 prioritised suggestions (risk, then timely, then opportunity) from alerts, herds, lots, workers, hives and seed lots, deduped by id. An action is named only when its tool is available.

#### Local telemetry

Per-session instrumentation counters kept in localStorage only; nothing is sent anywhere. It records events and the first chore and harvest day to answer whether the player found the loop, and hostile stored values parse to empty.

#### Ticket reconciliation

Compares a ticket's itemised net with the amount actually posted and shows a mismatch side by side instead of accepting it. Within one cent counts as a match; without both amounts only the destination is shown, or nothing.

#### Tool labels

Player-facing names for tools: catalog label first, then a verb-aware humanisation (get_elevator_slots becomes Check elevator slots), plus domain words. Unknown shapes keep their words and only lose underscores.

#### Tray tabs

The five bottom-tray tabs (home, journal, quests, crew, plan) with their single-key shortcuts, plus the key-to-tab lookup the keyboard handler uses. A pure table and one lookup.

#### Tutorial objectives

Persists objective progress per session in localStorage and builds the ten beginner objectives (plant, tend, harvest, sell, chore, bees, wildlife, release, pond, day 7). Storage failure is non-fatal; unreadable progress resets to empty.

#### Game types

The shared TypeScript vocabulary for the game UI: verbs, action and view definitions, inputs, options, targets and plans. Types only, no runtime logic, so every game module and panel agrees on one shape.

#### Verification panel

Builds the field-verification view: persisted outcomes (pass, fail, pending, rework), check kinds from the verify_field schema, prefilled args and the not-published list. Records are recognised by fields, not a guessed kind.

#### Farm view model

Compacts the turn context into bounded farm map tiles: fields with risk chips and sensors, herds with health band and withdrawal, buildings, weather and header lines. Text and numbers are clamped against hostile observations.

#### Farmhand voice

Picks one flavour line for the day boundary from phase, mail, cash delta and season. It never states a number the engine did not report and never contradicts the suggestion list; purely colour on the dashboard.

#### Water plan

Water desk logic: source rows, capacity meters, irrigation settlement and estimates, stage windows, winterisation, drought bands, right renewals, zone factors and sensor confidence. Each keeps only values a record actually reports.

#### Wizard state

The step, preview and receipt state machine for action dialogs: next walks steps then opens the preview, confirm works only from the preview, back steps back, restart resets. A pure reducer with no side effects.

#### Work window

Positions a recurring work window (plant, harvest, prune, thin) on the 365-day crop calendar. Day arithmetic is modulo the year, so a wrap window like prune 350-70 stays one window, reported as bands and days left or late.

#### Worker plan

Worker choices with flags, fatigue and shift data; a base-wage estimate that warns about overtime, fatigue, leave and shift overrun but leaves caps and actual pay to the engine; and a skill-shortfall helper.

### Islands and pages

Astro owns file routing under [[src/_astro/src/pages]], and each page mounts one React island.

The islands are [[src/_astro/src/islands/GameScreen.tsx]], [[src/_astro/src/islands/PlayScreen.tsx]], [[src/_astro/src/islands/RunsScreen.tsx]], [[src/_astro/src/islands/RunDetail.tsx]], [[src/_astro/src/islands/CompareScreen.tsx]], [[src/_astro/src/islands/SettingsScreen.tsx]] and [[src/_astro/src/islands/ModeChooser.tsx]]. Layouts are [[src/_astro/src/layouts/AppShell.astro]] and [[src/_astro/src/layouts/LaunchLayout.astro]].

#### AI cockpit screen

The `/ai` cockpit: model configuration with launch presets, a strategy brief, live job output with a log/timeline switch, cancellation and recent AI run decisions.

#### Compare screen

Two-run aligned NAV/cash chart over `/api/compare`, with evidence labels and no combined rank.

#### Guided Farm screen

Guided Farm, an intent-level human mode over the scored session: farm HUD, farmstead map, journal, action catalog, plan queue, shop, records and the Farm Office desks.

#### Mode chooser

The launch page island that remembers the last mode and links to Guided Farm, manual human play or the AI cockpit.

#### Play workspace screen

The play workspace: session creation, live turn context, field grid, holdings, weather, inbox, tool browser, schema forms, staged batch with preview, phase advance, practice branching, history and session SSE.

#### Preferences applier

Applies persisted display preferences (theme, density) to the document shell.

#### Run detail screen

Run detail: summary, replay, diff, timeline, report and transcript tabs for one run, with the transcript grouped into a per-domain decision trace.

#### Runs list screen

The filtered, paginated run list that routes into run detail.

#### Settings screen

Read-only server configuration plus persisted display preferences.

### Components

Shared React components render the desks and forms; the `ui/` directory is the vendored primitive set.

[[src/_astro/src/components/common/game-ui.tsx]] and [[src/_astro/src/components/common/game-flows.tsx]] hold the shared game primitives, [[src/_astro/src/components/game/domain-desk.tsx]] and [[src/_astro/src/components/game/record-page.tsx]] are the desk shells, and [[src/_astro/src/components/common/states.tsx]] plus [[src/_astro/src/components/common/session-list.tsx]] are the shared loading, empty and error views. Files under `src/_astro/src/components/ui/` are vendored shadcn-style primitives with no benchmark logic, so they are exempt from `@lat` anchors.

Implemented screens:

- [[src/_astro/src/islands/RunsScreen.tsx]] and [[src/_astro/src/islands/RunDetail.tsx]]: filtered run list plus summary, replay, diff, timeline, report, and transcript tabs.
- [[src/_astro/src/islands/SettingsScreen.tsx]]: provider key management (masked status, add/replace, delete), read-only server configuration, and persisted display preferences.
- [[src/_astro/src/islands/CompareScreen.tsx]]: two-run aligned NAV/cash chart over `/api/compare`, with evidence labels and no combined rank.
- [[src/_astro/src/islands/GameScreen.tsx]]: Guided Farm, an intent-level human mode over the same scored session. It shows a phase-tinted farm HUD, acre-weighted SVG farmstead treemap with crop-toned plots and a selected-entity quick-action panel, a tabbed plain-language journal (turns, inbox, alerts, deadlines) with local turn history, first-week objectives, static “Today at the farm” suggestions, and an action catalog with schema-derived controls, metadata-rich entity options, target summaries, suggested seed units from acres and catalog seed rate, Auto-bind machine/operator inputs, dry-run preview, a plan queue that batches chores into one dispatcher round, an in-session Shop for seeds, inputs, animals, equipment and people, a searchable Records directory, a More Tools index covering every available tool, a Farm Office dialog with domain tabs and dedicated desks for fields, crops, animals, equipment, people, finance, market, settlement, contractors, storage, processing, water and energy, pests, information, history, programs, land, perennials, manure, neighbours, integrity and certification, record detail with live observation metrics, linked records from server id links, id mentions, an inventory-aware market board, and section-scoped actions. The market desk renders saleable-lot cards with quality haircuts, buyer standing and fee bands, the elevator queue, a futures/option position book with margin cover, and marketing advice provenance from the bounded `desks` projection; the storage desk adds bin capacity gauges, alerts and holding-window risk lots. A "Next up" hero action surfaces the best chore with a reason, and an unscored Milestones panel tracks ten achievements from the persisted journal. The Farm Handbook dialog ([[src/_astro/src/components/game/glossary-dialog.tsx]] over [[src/_astro/src/game/glossary.ts]]) defines 57 farm terms in plain language, and the action dialog links the terms mentioned in a hint. The action dialog is a Details → Review wizard that requires a dry-run preview before confirmation and renders an itemized settlement ticket when the preview carries net cents, and the market desk's Guided Sale wizard walks lot → channel → estimate ticket before opening the engine-backed sale form, the contractor desk's Guided Booking wizard walks field → service → week → crew-cost estimate before the hire form, and the people desk's Guided Task wizard walks chore → worker → hours → wage estimate before the task form. The crop desk's Guided Season wizard walks field → operation with a field-state preview and agronomic warnings, and the animals desk's Guided Care wizard walks herd → operation with a herd, housing, withdrawal and health preview. The settlement desk's Guided Haul & Settle wizard follows Book → Haul → Settle from the delivery queue. Turn receipts itemize the bounded result details and journal entries link to the records their calls mention. Saleable lots expand into a quality drawer that explains every deduction, and the settlement desk compares the ticket net with the posted amount. Harvest attribution links field lots to pest and alert causes, and the action dialog reconciles settlement lines against net. The Farm Office desks also render counterparty pages and a power/outage panel, herd pages, machine dossiers, contractor quote comparison and capacity calendars, worker rosters and task queues, loan/covenant/policy tables and parcel/lease/easement/auction tables. The long-tail desks also render threshold/resistance, water capacity, storage/MMP, vintage, sensor/subscription, competitor standing, automation controller, input and integrity panels from the bounded projections. Guided Farm also has a crew oversight panel, field tillage work orders, worker hire/manage/train actions, seed entry at session creation, keyboard confirm, a focus-trapped action dialog, contextual action hints, a first-run onboarding dialog, a season-progress HUD, a day-recap dialog, objective completion toasts, a manual-mode escape hatch, and a developer-only call inspector. [[src/_astro/src/game/action-catalog.ts]] maps chores to tool calls across crops, animals, people, market, finance and specialist domains, [[src/_astro/src/game/view-model.ts]] projects the turn context, [[src/_astro/src/game/language.ts]] explains result codes and persists the journal, and [[src/_astro/src/game/tutorial.ts]] tracks local objective progress.
- [[src/_astro/src/islands/PlayScreen.tsx]]: the play workspace with session creation, live turn context, field grid, holdings, weather, inbox, tool browser, schema-driven forms, staged batch with preview, phase/day/reflection advance, practice branching, history, and session SSE.

[[src/_astro/src/state/ui-state.ts]] persists theme, density, event-rail, and seed-visibility preferences.

Shared modules live under [[src/_astro/src/api]], [[src/_astro/src/hooks]], [[src/_astro/src/lib]] and [[src/_astro/src/dev]].

The guided-farm planning modules live under [[src/_astro/src/game]].

Island modules live under [[src/_astro/src/islands]].

Shared component groups live under [[src/_astro/src/components/common]], [[src/_astro/src/components/game]], [[src/_astro/src/components/play]], [[src/_astro/src/components/ai]], [[src/_astro/src/components/layout]], [[src/_astro/src/components/forms]] and [[src/_astro/src/components/dev]].

#### Milestones panel

Achievements card listing earned and locked milestones with their cosmetic rewards. Mounted on the farm summary; rewards are cosmetic only and never part of the score.

#### Action dialog

Modal that runs one engine chore through Details, Review and receipt stages with field validation, dry-run preview and settlement ticket. Opened from the action dock; nothing commits until the player confirms.

#### Action dock

The main chore picker: recommended action, intent tabs, search box and two-line action chips. Engine verbs become player intents; each confirmed chore spends one round of the day.

#### Action input controls

Typed form controls for a game action's arguments (select, multiselect, list, boolean, number, text) with labels, hints and inline errors. Used by the action dialog; option lists are capped at 200.

#### Animal care wizard

Two-step guided flow to pick a herd and an available animal operation, preview the plan, then open the prefilled herd form. Mounted from the Animals desk; the cost lines are engine estimates.

#### Animals desk

Livestock hub: herd board and herd pages, housing gauges, pasture rotation and leases, fish ponds, species chores, herd work and a livestock record browser. Every chip is an engine reading; lists are capped.

#### Apiary desk

Bee hub with hives, bloom, forage, pollination and siting tabs. Hive cards are engine readings, not projections; the hive list is capped at 40 and quick actions at 10.

#### Buyer card

One counterparty's standing facts (band, score, price and terms multipliers, receivable) shared by the Market and Neighbours desks. Delivery history and payment record are marked not published, never reconstructed.

#### Cash readout

Cash figure with a count-up to the settled value and the turn's delta beside it. Mounted in the game tray. The final number is always the engine's value; reduced motion shows it immediately.

#### Certification desk

Certification hub: program table, welfare and grass-fed cards, searchable cert records with detail, related deadlines and quick actions. Values come from the published observation; missing cells say not published.

#### Chain map panel

Dependency chain map over persisted record carriers: origin list, hop inspector and break-plan card. A hop is drawn only from a recorded id-valued carrier; unpublished values say so instead of being reconstructed.

#### Contract book

Tabbed card for the Market desk: signed contracts with variant comparison, buyer receivables and the negotiation room (band bar, transcript, offer composer). The reservation price is hidden by design.

#### Contractor booking wizard

Three-step wizard (field, service, crew week) that estimates a contractor job and opens the prefilled hire form. Mounted from the contractor desk; the ticket is an estimate because the engine quotes at booking.

#### Contractor desk

Custom-crew hub: service tiles, bookings list, quote comparison by week, contractor standing, selected record, field verification and capacity calendar. Quotes and capacity are the engine's; the desk prices nothing itself.

#### Counterparty panel

Buyer, neighbour and partner browser with search, standing gauge, published causes, terms, warnings and linked history. Mounted on the Market and Neighbours desks; older standing events are not retained, so are absent.

#### Coverage receipt

Per-order worked versus planned acres and zone progress for running passes, with map-state notes and cap explanations. Percentages are exact engine values; a simplified map is a view, never a wrong number.

#### Crop desk

Crop hub: catalog and guide, rotation, field conditions and harvest readiness, inputs (nutrients, pH, amendments, seed, labels), pass planner, stands, nursery and enterprise records. It repeats projections and derives none.

#### Crop season wizard

Two-step guided flow to pick a field and an available crop operation, with a rotation and plant-back aware preview, then open the prefilled field form. Mounted from the Crop desk; cost lines are engine estimates.

#### Dairy desk

Milk room: per-herd tank temperature, dump share, lactation, SCC, mastitis, crew, withdrawal clocks, each with its sale gate and dairy actions. Tank bands are teaching guidance; engine dump and sale rules stay the authority.

#### Day clock and sleep dialog

Phase clock helpers and the sleep dialog: advance one phase, to a morning, or 1-30 days with an interrupt choice. The span is clamped to the season horizon and a sleep cannot be undone.

#### Day recap dialog

End-of-day recap: farmhand line, delta summary, the engine's Night close order, automation results and next-step suggestions. A Night step with no projection says so rather than being guessed.

#### Decision trace panel

Groups transcript tool calls by round with plain-language explanations of rejected calls, a domain overview and a recent-errors timeline. Read-only: it parses entries the engine recorded and infers nothing else.

#### Desk props contract

Shared props for domain desks rendered in the Farm Office: turn context, session detail, actions, the action opener and the desk switcher. Type-only; it renders nothing and holds no state.

#### Destination board

Elevator receiving board shared by the Settlement desk and the haul wizard's first step: capacity gauge, queue cost and receiving-day slots. It publishes elevator facts only; the ranked net matrix lives in get_elevator_matrix.

#### Disaster desk

Recovery hub for open disasters: event cards with notice clocks, document checklists, acre caps, aid pools, recovery ledger and an advisory response recap. The response score never mints cash or erases loss.

#### Domain desk layout

Shared section layout for Farm Office domain desks: title, subtitle, stat strip, action slot and body. Presentational only - it holds no state and reads no game data.

#### Equipment desk

Machine hub: fleet list, machine dossier, fuel depot, winter lay-up and cold watch, automation rules and nightly log, power panel, dryer, forage planner, workshop actions and auction check. Readings are the engine's; lists are capped.

#### Farmstead board

Clickable card board for fields, herds, buildings and the apiary with procedural micro-visuals and a hover inspector. Mounted on the overview; it scales to any entity count and draws no illustrated map.

#### Farm desk

Overview desk: freshness stamp, Needs-you queue, cash strip, opportunity board and active domains. Rows come only from published fields; a row without an enabling tool stays visible and says so.

#### HUD and quests

Top HUD strip (day, phase, weather, cash, action pips, Run details) plus the first-week quest card. Time controls are omitted on read-only surfaces; under partial fidelity a missing value is never shown as zero.

#### Field desk

Field hub: zone board and strip overlays, grid telemetry, lime, water and microclimate, greenhouse houses, companion cover, nursery, sensors and the field record browser. Values are mirrored from the observation, never threshold-guessed.

#### Field pass planner

Stone-survey, cover-mix credit and weed-window rows per field, each with tolerance meters and buttons that prefill the stone pick, weeder or row hoe action. A field without a survey still gets a row.

#### Stand and replant card

Per-field emergence, crust loss and the engine's replant verdict, plus condition rows (pH, soil water, WFPS, drainage, pest) and a forecast band. Reused by the Crop, Water and Pest desks; no UI threshold decides a replant.

#### Finance desk

Money hub: cash, debt, NAV, credit line, lender shelf, tax, farm plan, emergency credit, borrowing base, co-op capital, insurance, carryover and the finance record browser. Gauges marked derived are labelled; the engine settles the rest.

#### Florist bench

Flower processing bench: grade mix, enterprise budget, graded lots with vase life and sale gates, cull tray, cooler state and packing-line comparison. Only published flower facts show; missing margins are named, not reconstructed.

#### Game tray

Right-hand tabbed tray keeping every reference panel one click away while the farm stays visible. Tabs can carry badges or a lock with its reason, and the island may drive the tab from keyboard shortcuts.

#### Farm handbook dialog

Searchable glossary modal with category filters, opened from tips and terms across the dashboard to explain farming vocabulary in plain language. It reads the static glossary only.

#### Grain sale wizard

Two-step sale flow: pick a storage lot and quantity, then a sale channel, with a settlement-ticket estimate and sale gate before opening the prefilled form. The title names the family; the estimate never replaces the engine ticket.

#### Grid telemetry board

Grid drawer on the Field desk: world identity, roll-up cache, per-field cell size, LOD state and settled quality, day-close receipt, zone strips, burn summary and layer inventory. Every number is the engine's; snapshots stay in get_grid_status.

#### Haul and settle wizard

Two-step delivery flow: pick a lot and quantity, then continue a booking or book a new one, with a settlement estimate and destination board before opening the next chain action (book, haul, settle).

#### History desk

Run history tabs: transcript with tool filter and paging, advisor prompt-budget view, timeline, complaint chain map, inbox and rollback evidence. It reads recorded evidence only and marks unpublished seams instead of claiming a restore.

#### Info desk

Information hub: town board of rumours, events and knowledge flags, plus inbox, notebook, sources and plans, skill and value, and the information record browser. Rumour reliability is a published band, never a hidden draw.

#### Insurance claim wizard

Guided claim flow: pick a policy, describe the incident (cause, acres, note), review an estimate, then open the prefilled claim form. Indemnity is priced by the engine, never by this wizard.

#### Integrity desk

Audit desk with Boundaries, Records, Money and Lens tabs: link chains, guard state, domain coverage, probes and findings, ledger, lender pledge, carryover and advisory evidence. Unpublished seams are marked, never passed.

#### Irrigation pass wizard

Three-step water pass: choose a field, set depth and source, then review an estimate with water-right, service and drought checks before opening the irrigation form. The engine gate can block the pass; the receipt repeats settled values.

#### Farm journal

Turns, inbox, alerts, deadlines and notices with a crop/animal/money filter. Each tab is a bounded list with the published total beside it; entries link to records and codes are explained in plain language.

#### Keyboard shortcuts dialog

Modal listing the fixed shortcut keys plus one per tray tab, opened with ?. Shortcuts are ignored while typing or while a dialog is open.

#### Land desk

Land tab desk in the Farm office: searches parcels, leases, easements and auction lots, shows tenure/rent details, lease obligations and a guided renewal wizard.

#### Lease renewal wizard

Three-step ChoreWizard (lease, term, review) opened from the Land desk that prefills the renewal action and hosts the negotiation room for offers, settle, reopen and withdraw. The engine settles terms.

#### Lens library

Read-only reconciliation panel for the committed lens artifact: seed selector, per-lens pass/proxy verdicts, shared-evidence findings and hash lines. Fetches from the server; nothing is reconstructed.

#### Lime card

Decision card on the crop/field flow: per-field soil pH against the engine's target band, lime rate and spreader-kit state, with prefills for spreading, buying lime and fitting a kit.

#### Machine care wizard

Two-step ChoreWizard (machine, operation) that lists machines with condition and available workshop or sale actions, previews engine costs and opens the chosen machine form.

#### Manure desk

Manure tab desk: storage/compost/land-return/compliance panels over the engine's manure projection, waste duties, fines and MMP status, plus a guided spread wizard. Missing values are marked, not guessed.

#### Manure spread wizard

Two-step ChoreWizard (field, amount) for manure application: picks field, herd, storage and tonnes, checks setbacks, winter window and agronomic cap, then opens apply_manure with the previewed arguments.

#### Market depth boards

Collection of market panels used by the Market and Settlement desks: saleable lots with quality detail, buyer comparison, settlement ticket and receipts, custom hire, marketing signals and bounded engine slices.

#### Market desk

Market office tab: price and input boards, inventory, seasonal position, store-or-sell advice, saleable lots, buyer board and guided sale/contract flows. Quotes are engine values; nothing is re-quoted client-side.

#### Memory notebook

Farm notebook card: lists memory sections, a bounded archive browser with restore-this-value (confirmed), scratchpad editing and export, all driven through the engine's memory tool actions.

#### Neighbours desk

Neighbours tab desk: relationship board, standing strip, shared capacity, basis panel, unofficial relative-NAV standings, reputation, buyer standing and apiary channel. Relative NAV is context only, never scored.

#### Nursery card

Nursery batches card on the Field and Crop desks: readiness window, tonight's establishment estimate (never re-derived), frost gate, warm-window advice, stand reconciliation and raise/plant actions.

#### Farm office dialog

Full-screen office dialog with per-domain tabs (fields, market, manure, neighbours…) that mounts each desk, plus overview KPIs and record search. Every KPI is a published engine slice, never zeroed.

#### Onboarding dialog

Modal shown once per session on first entry: farm name, welcome copy and bullets from the onboarding card, with Skip and Start farming both marking it seen.

#### Outcome banner

Explains one preview or turn result: held/failed/ok headline, plain sentence, next-step tool button, truncation detail, bounded receipt rows and the engine witness strip (state hash, NAV, dedupe, rollback).

#### People desk

People office tab: crew hierarchy cards, delegation policy and board, coverage gaps, owner day, payroll, certification ledger, side income and employer obligations, with a guided task wizard.

#### Perennial desk

Perennials office tab: block board and plan, phenology strip, vintage timeline, care-window alerts, fruit lots and a block hub with prune/thin/harvest prefills. Read-only projections plus catalog actions.

#### Pest desk

Pests office tab: pest/scouting records, pressure and threshold meters, resistance history, beneficial releases, wildlife controls, weed screen and sprayer/protection drawers, plus guided triage.

#### Pest triage wizard

Three-step ChoreWizard (field, problem, review) that reads reported threshold, resistance, weather and treatment values, then opens the best matching pest action with field and target prefilled.

#### Plan tray

Card listing the queued chore plan with call and round counts, reorder/remove controls, Run/Preview/Clear buttons and inline preview results. Used to stage several chores before committing a round.

#### Power panel

Power and backup card: grid seam, generator fuel/reserve nights, transfer switch, automation paused by outages, asset table and alerts. Fuel reserve is an estimate; missing values are marked.

#### Processing batch wizard

ChoreWizard for a value-added batch: picks a processing line, an accepted lot and a quantity capped at remaining capacity, then opens the processing form. process_value_added_batch gets no quantity prefill.

#### Processing desk

Processing office tab: line cards with capacity, aging, sale preview and lot inspector, capacity planner, packhouse grading, florist bench, records and the guided batch wizard.

#### Program application wizard

Three-step ChoreWizard (program, acres, review) that previews a program plan and checklist, then opens the matching program/certification action with the program id prefilled.

#### Programs desk

Programs office tab: application/certification/lease records with financials, timeline, spot-check, audit and NAV-delta sections, related deadlines, quick actions and a guided application wizard.

#### Receipt celebration pieces

Small presentational pieces for settled receipts: a monogram initials badge, a wax-seal stamp (settled or not) and a money line. Used wherever a receipt is celebrated; no game logic.

#### Record page

Read-only detail pane for one entity record: kind/id header with copy, detail text, scalar fields and live metrics formatted as money where the key ends in cents. Embedded by dialogs that browse records.

#### Records dialog

Modal reference list of every record id the farm knows, filterable by kind and search, capped at 400 rows, with copy-id buttons for forms that ask for an id.

#### Sale gate banner

Ordered sale-gate checklist shared by livestock, milk, flower, grain and cull sales: each block names its status, detail, days left and remedy action, so a refused sale never looks like a bug.

#### Season journey

Four-season progress ribbon for the HUD showing the current season, past/future markers, and year, month, day and phase. Pure presentation of the calendar view.

#### Season recap dialog

End-of-season modal summarizing settled cash, engine marks, weather, inputs, spatial evidence, score with components and gates, decision categories and next steps, plus a cosmetic rank and new-season button.

#### Security desk

Security office tab: control catalogue with alarm inbox, incidents with playbook response actions, flood watch, gate access lists and the theft log. Unavailable meters are named rather than faked.

#### Seed production card

Seed board card: per-lot SKU approval, purity, isolation, refuge, licence and cleanout state, saved-seed holds with relicense, seed tickets and explicit not-published consequences. Gate values come from the projection.

#### Selected entity card

Compact card beside the farm board for a selected field, herd or building: summary, risk chips, sensor chips and buy/replace sensor, plus at most six direct actions with the rest left to the dock.

#### Settlement desk

Settlement office tab: ticket/contract lists, destination board, receipts, delivery queue, buyer board, tabbed priority/recovery/discharge/recap, and a guided haul-and-settle wizard. Estimates are marked, never settled.

#### Farm shop dialog

Modal shop with seeds, inputs, animals, equipment, processing and people tabs; product lists open the relevant order/buy action, and the machinery tab compares new, used and lease against cash.

#### Sprayer care card

Sprayer care: tank residue per machine, label pre-flight, stored product shelf life, pollinator notices, rinsate disposal and contamination/spill rows, each repeating the server projection with reasons for missing values.

#### Start farm screen

Front door of Guided Farm: hero copy, new-farm form (name, farmer, horizon, seed, blind seed), a how-a-turn-works card and the list of farms in progress.

#### Storage desk

Storage office tab: structure status and detail, lot passport, storage hints and engine gate flags, risk table, records and quick actions. The engine owns every storage gate; the desk only repeats what was published.

#### Suggestions panel

Today-at-the-farm card: up to four state-derived hints with Open buttons, the rest folded into details, plus a rotating glossary tip chosen from the day. The dock carries the top suggestion.

#### Telemetry card

Development-only card that re-reads local session instrumentation when refreshKey changes and prints summarized counters. Nothing leaves the machine.

#### Tool index dialog

Modal index of every tool available this phase, searchable by label, tool name or description, filterable by domain and guided-only, capped at 200 shown rows; choosing one opens its action.

#### Water desk

Water & Energy office tab: capacity, sources, rights and renewals, source comparison, pivots, frost/winterisation, drainage, energy export and a guided irrigation wizard. Engine figures only; missing values are marked.

#### Weather strip

Weather surface for Guided Farm: today's hazards, heat dome, work-window verdicts and a seven-day outlook with engine bands and settled/estimate labels. Nothing is re-derived from a threshold.

#### Winter wheat card

Per-field winter-wheat commitment rows: vernalization chilling against requirement, photoperiod response, next-year harvest window and horizon notice, read from field observations and the crop catalog.

#### Work orders desk

Work orders card: status groups, priority queue with fairness notes, paused/overdue rail with auto-cancel TTL, coverage receipt, capacity board and catalog-driven verbs. The scheduler's internal comparator is not exposed.

#### Work window strip

Crop-year strip for one work window (planting, harvest, prune, thin and more): optimum bands, today marker and days left or late text. Shared by perennial and other window-driven cards.

#### Worker task wizard

Three-step ChoreWizard (chore, worker, hours) for assigning a task: lists chores and workers with fatigue/skill gauges, blocks skill shortfalls, previews the base wage, and opens assign_task prefilled.

#### Workforce panel

Crew card: owner hours/span, hired workers with skill, wage, fatigue, morale and certifications, and hire/manage/train/fire shortcuts taken from the available tools.

#### Job List and Recent Runs

Sidebar cards on the AI command screen: selectable recent jobs that attach the live output view, and the latest AI runs linking into their transcripts. Job status, model and NAV come from the server.

#### Live Output Panel

Live provider output for the selected job: status, exit code, duration, progress badges, cancel, and switchable log or timeline views. Streams over SSE; Cancel is disabled when the job cannot be cancelled.

#### Log Panel

Structured, filterable view of a job's captured output: parses JSON log records, keeps plain text raw, filters by level, stream and search, auto-scrolls, and offers copy and download. Only the newest 1000 rows render.

#### Model Select

Single-model picker fed by the provider's advertised catalog, with a cog to hide models per provider (persisted in localStorage). Only listed models can be picked; a hidden or unlisted value is replaced by the first enabled model.

#### Provider Select Field

Provider dropdown (openrouter, opencode, ollama) that disables live providers without configured credentials, with a shortcut to manage keys in Settings. Used by the AI setup form; it never reads or shows the keys.

#### Session Span Field

Chooses how many simulated days share one provider conversation before context resets, from the shared job limits. Longer spans keep more history in every request; the default is one day.

#### Chore Wizard Frame

Shared header, honesty chips and next-step note wrapped around the guided chooser wizards that prepare a tool call. Nothing is committed here; the full form with exact costs opens next.

#### Error Boundary

React error boundary and HOC that keeps one crashed island from blanking the page: it shows the label and error message with a Try again reset, and logs the component stack.

#### Evidence Drawer

Side sheet for every evidence surface: stacked sections, a provenance chip (run, hand or not published), copyable ids and an honest unavailable row. It renders only what the engine published and derives no value.

#### Game Flow Widgets

Reusable play widgets: preview panel, settlement ticket, market board and the step/preview/receipt action wizard. Money states are labelled estimate, settled or range so a projection is never read as a promise.

#### Game UI Primitives

Shared play-view primitives: mode, risk and basis badges, alert rows, gauges, receipts, ledgers, queues, calendar strip, entity picker and desk KPI header. Not-published is a first-class state; a figure never appears without its basis.

#### Session List

Card listing live and resumable human sessions from the server, with day, phase, practice or scored and resumable badges; clicking opens the session. Shows loading and error states. Mounted on the sessions screen.

#### Shared Page States

Page-level building blocks: header, loading skeleton, stat card, empty and error states (API errors include code and request id), and key/value rows. Mounted across the web client's pages.

#### Toast Store

Nanostores atom behind the toaster: pushToast adds a notification and auto-dismisses it after six seconds, dismissToast removes it. Milestone toasts can request the celebration styling.

#### Toaster

Fixed, aria-live notification stack that renders the toast store with variant styling and a dismiss button. Celebrating milestone toasts get the fanfare motion class; it never blocks clicks outside the toasts.

#### Workspace Tabs

Accessible tab strip shared by workspaces: one labelled tablist with roving tabindex and arrow, Home and End keys. The selected id is owned by the desk, so the strip never decides the active view.

#### Dialog Harness

Development-only page that mounts the real action dialog for one action chosen by URL parameters (action, state, theme), with canned previews and results. Used to inspect dialogs without playing; not part of the game.

#### Schema Form

Renders a tool's JSON schema as typed inputs - enums, numbers, booleans, arrays, nested objects, oneOf variants and entity pickers - with defaults applied and readOnly fields locked. Fields beyond eight sit under More options.

#### Theme Toggle

Header button cycling the theme between Auto, Light and Dark, driven by the persisted UI state store. The label always names the current theme, so colour is never the only signal.

#### Run Evidence Card

Validity evidence for one saved run: gate rows, completeness, V9 security, baselines and catalog provenance, plus a JSON download. It reports only what the run record proves; publication is decided elsewhere.

#### Alert and Deadline Lists

Farm alerts and opening obligations for the play view: alerts sorted by severity and enabling tool with an actionable filter, deadlines grouped by days until due. Routine notices sit behind All; chips can open their tool.

#### Farm Field Map

Schematic field grid on the play view: one tile per reported field showing crop, stage and acres, selected with a click. Colour groups fields by crop for readability only; it is not a geographic map.

#### Holdings Card

What the farm owns right now - animals, machinery, workers, buildings, processing lines and inventory - each with shortcut tools. Rows are truncated to five per section; disabled tool buttons carry their prerequisite.

#### Inbox Card

Results from informational, read-only tools; nothing listed was executed. Entries can be filtered by tool, expanded and dismissed, with dismissals persisted per session in localStorage. Shows the newest three until expanded.

#### Preview Results

List of per-action preview tickets shown before a player confirms a chore. It renders nothing when there are no results; each ticket reports ok or refused and the details the engine returned.

#### Preview Ticket

One action preview: ok or refused badge, changed sections, message and grouped details (money, effect, risk, timing, reference). Values are formatted for reading, never invented; estimate rows are marked with ~.

#### Release Panel

V1-V13 release gate ladder plus run-artifact rows for the run detail view, each expanding into the evidence drawer. Missing gates are listed; absent evidence reads as not evaluated rather than being hidden or guessed.

#### Weather Card

Today's weather chips and a seven-day outlook derived from the run seed, with spray, harvest and outdoor work-window status. Mounted on the play view; it renders nothing when no weather is published.

## Verification

Server sources typecheck under [[src/_elysia/app/tsconfig.json]]. `astro check` typechecks the Astro pages and React islands, and `astro build` compiles every page into static output for the Elysia static server.

Server unit tests cover protocol validation, run-reference safety, redaction, provider-key storage and routes, and serve-argument parsing. Web unit tests cover query-param routing and the session reducer. The web build and `astro check` require the Astro dependencies already declared in [[src/_astro/package.json]].
