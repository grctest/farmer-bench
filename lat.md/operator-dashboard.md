# Operator dashboard

The operator dashboard is a local Elysia API plus an Astro web client. The server reads benchmark artifacts through the public API; the browser talks only to `/api`.

The two projects sit outside `src/farmbench`: the server in `src/_elysia/app` and the web client in `src/_astro`. Neither changes simulation, scoring, catalogs, or golden artifacts. The server treats [[src/farmbench/index.ts]] as its only benchmark entry point.

## Server composition

[[src/_elysia/app/src/app.ts#createServerApp]] builds one Elysia instance from a [[src/_elysia/app/src/context.ts]]: security hooks, config routes, run routes, season routes, job routes, an error mapper, and optional static serving.

`farmbench serve` is parsed by [[src/_elysia/app/src/serve-args.ts#parseServeArgs]] and executed by [[src/_elysia/app/src/serve.ts#runServeCommand]]. It loads settings, verifies the data directory, loads the catalog bundle, builds the job runner, starts the listener on `127.0.0.1:4310` by default, and stops jobs and the server on `SIGINT`/`SIGTERM`. `--api-only`, `--dev`, `--token`, `--token-ttl`, `--session-idle`, `--secure-cookies`, `--host`, `--port`, `--data-dir`, and `--no-open` are supported.

[[src/_elysia/app/src/plugins/security.ts#securityPlugin]] checks the `Host` header, rejects cross-site mutations through `Origin` and `Sec-Fetch-Site`, adds the CSP and related headers, and, when `--token` is configured, accepts either a signed bearer JWT or the HttpOnly operator cookie backed by [[src/_elysia/app/src/auth/operator-sessions.ts#OperatorSessionStore]]. `GET /api/health` and static assets remain reachable without a token.

Plugin modules live under [[src/_elysia/app/src/plugins]].

### App and context

[[src/_elysia/app/src/app.ts#createServerApp]] assembles the instance from a [[src/_elysia/app/src/context.ts]] carrying settings, run access, the job runner and provider configuration; no route reaches outside that context.

#### Server app

[[src/_elysia/app/src/app.ts]] builds one Elysia instance: security hooks, config, run, season, lens, job, model and session routes, the error mapper and optional static serving.

#### Server context

[[src/_elysia/app/src/context.ts]] types the settings, run access, job runner, session manager, provider keys, logger and listener facts that every route and plugin receives.

### Serve command

[[src/_elysia/app/src/serve-args.ts#parseServeArgs]] parses `farmbench serve` flags and [[src/_elysia/app/src/serve.ts#runServeCommand]] loads settings, verifies the data directory, loads the catalog, starts jobs and the listener, and stops both on `SIGINT`/`SIGTERM`.

#### Serve flags

[[src/_elysia/app/src/serve-args.ts]] parses the `farmbench serve` flags into defaults and renders the help text.

The supported flags are `--port`, `--host`, `--data-dir`, `--token`, `--token-ttl`, `--session-idle`, `--secure-cookies`, `--api-only`, `--dev` and `--no-open`. `--token` must be at least [[src/_elysia/app/src/auth/token.ts#MIN_OPERATOR_TOKEN_LENGTH]] (32) characters, and the same secret signs the printed exchange JWT.

#### Serve startup

[[src/_elysia/app/src/serve.ts]] loads settings, verifies the data directory, loads the catalog, builds keys, jobs and sessions, starts the listener and stops everything on `SIGINT`/`SIGTERM`.

### Security and static serving

[[src/_elysia/app/src/plugins/security.ts#securityPlugin]] enforces the Host, Origin and `Sec-Fetch-Site` checks, CSP headers and optional bearer or operator-cookie authentication; `plugins/static.ts` serves the built web client when a build directory exists.

#### Security plugin

[[src/_elysia/app/src/plugins/security.ts]] checks the Host header, rejects cross-site mutations via Origin and `Sec-Fetch-Site`, sets CSP and related headers, and verifies the signed bearer JWT or opaque operator cookie when a token is configured.

#### Static client serving

[[src/_elysia/app/src/plugins/static.ts]] mounts the built Astro client through the Elysia static plugin when a build directory exists, so API and dashboard share one origin.

### Operator sessions

The printed dashboard token is exchanged for a revocable HttpOnly cookie session; no token is stored by the browser.

[[src/_elysia/app/src/auth/token.ts#signOperatorToken]] signs the one-time exchange JWT printed by `farmbench serve`, and [[src/_elysia/app/src/auth/operator-sessions.ts#OperatorSessionStore]] keeps hashed opaque session ids in memory with a sliding seven-day idle timeout. The exchange JWT is single-use: it carries a `jti`, and [[src/_elysia/app/src/plugins/security.ts#securityPlugin]] atomically records that id on the first `POST /api/auth/session`, prunes it at expiry, and refuses a replay as already used. With `--token` set the consumed ids live in the durable ledger [[src/_elysia/app/src/auth/consumed-tokens.ts#ConsumedTokenStore]] (`dataDir/operator-consumed-tokens.json`, atomic write + TTL pruner, fail-closed on a corrupt ledger), so replay is refused after a restart or in another dashboard instance; its per-id claim files are collected once their token expires. Without a data dir the process-local map remains a compatibility fallback. [[src/_elysia/app/src/routes/auth.ts#createAuthRoutes]] serves the exchange, status/keepalive, and logout endpoints, [[src/_elysia/app/src/auth/cookies.ts#operatorCookie]] serializes the HttpOnly SameSite cookie, and [[src/_elysia/app/src/plugins/security.ts#securityPlugin]] accepts it alongside bearer tokens. The web client captures the fragment token in memory, strips it from the URL, and exchanges it once through [[src/_astro/src/api/operator-session.ts#createOperatorSession]].

### Operator authentication

The local dashboard exchanges a one-time URL token for an HttpOnly cookie session.

[[src/_elysia/app/src/auth/token.ts#signOperatorToken]] signs the JWT printed by `farmbench serve`, [[src/_elysia/app/src/auth/cookies.ts#OPERATOR_COOKIE]] names the opaque session cookie (bounded parsing, malformed entries ignored), and [[src/_elysia/app/src/auth/operator-sessions.ts#DEFAULT_OPERATOR_SESSION_IDLE_MS]] sets the seven-day sliding idle timeout for the in-memory, revocable store. The exchange JWT is single-use: its `jti` is consumed by the first `POST /api/auth/session` and persisted in `ConsumedTokenStore` when a data dir is configured, so a replayed bearer token is rejected even after a restart. [[src/_elysia/app/src/routes/auth.ts#createAuthRoutes]] serves the exchange and logout; the browser half is [[src/_astro/src/api/operator-session.ts#OperatorSessionError|operator session]].

## Server entry and HTTP

The server's module barrel, HTTP helpers and SSE transport keep route handlers thin.

[[src/_elysia/app/src/index.ts]] is the server module barrel, and [[src/_elysia/app/src/http.ts#RouteContext]] carries the typed request context every route handler receives. [[src/_elysia/app/src/sse.ts#SseStream]] owns event framing, heartbeats, the replay ring and byte-budgeted slow-client closure for every streaming route.

### Module barrel

[[src/_elysia/app/src/index.ts]] re-exports the server surface that `farmbench serve` and the tests import, so callers never reach into individual route modules.

#### Entrypoint and barrel

[[src/_elysia/app/src/index.ts]] is the process entrypoint behind `farmbench serve`: it invokes the serve command and exits cleanly when it returns nothing.

### Request context

[[src/_elysia/app/src/http.ts#RouteContext]] types the per-request context (ids, body, query, set) that every handler receives, keeping envelope construction uniform.

#### HTTP context types

[[src/_elysia/app/src/http.ts]] types the per-request contexts (request, params, set, error, auth) and offers [[src/_elysia/app/src/http.ts#routeParam]] so handlers read Elysia values uniformly.

### Streaming transport

[[src/_elysia/app/src/sse.ts#SseStream]] frames named events, sends heartbeats, replays missed events from a bounded ring by `Last-Event-ID`, and closes slow clients instead of buffering without bound.

The stream body is a `ReadableStream` whose high-water mark is a byte budget (2 MiB default, overridable via `maxQueuedBytes`) with chunk sizes measured by `byteLength`; once queued bytes exceed it (`desiredSize < 0`) the stream is closed rather than growing.

#### SSE stream

[[src/_elysia/app/src/sse.ts]] frames named events, sends heartbeats, replays missed events from a bounded ring by `Last-Event-ID`, and closes slow clients instead of buffering without bound: queued bytes are capped by a 2 MiB default byte budget, after which the stream closes.

## Provider configuration

Provider credentials, model catalogs and prompt budgets are read server-side and never sent to the browser.

[[src/_elysia/app/src/provider-keys.ts#PROVIDER_KEY_IDS]] is the closed key vocabulary, and [[src/_elysia/app/src/redact.ts#configView]] publishes only configured state, a last-four mask, and the credential source. [[src/_elysia/app/src/provider-models.ts#ProviderModelCatalog]] caches the model list for [[src/_elysia/app/src/provider-models.ts#PROVIDER_MODEL_CACHE_TTL_MS]], and [[src/_elysia/app/src/prompt-budget.ts#promptBudgetView]] reports the bounded prompt budget.

### Provider keys

[[src/_elysia/app/src/provider-keys.ts#PROVIDER_KEY_IDS]] is the closed key vocabulary; keys resolve from the environment or the dashboard's stored source and are only ever reported as configured booleans.

#### Provider key store

[[src/_elysia/app/src/provider-keys.ts]] defines the closed key vocabulary and the store that seeds from the environment, persists dashboard edits with owner-only permissions, records deletions and exposes only masked views.

### Ollama settings

The Ollama address is editable from Settings, persisted on the server, and applied to new jobs and sessions without a restart.

[[src/_elysia/app/src/server-settings.ts#ServerSettingsStore]] keeps dashboard overrides for the Ollama address and context length over the startup environment in `server-settings.json` with owner-only permissions. [[src/_elysia/app/src/routes/config.ts#createConfigRoutes]] serves `PUT` and `DELETE /api/config/ollama`; the config view reports the current values and whether each came from the environment, the dashboard, or the built-in default. Jobs receive the saved values through `FARMBENCH_OLLAMA_BASE_URL` and `FARMBENCH_OLLAMA_CONTEXT_TOKENS`, and the model catalog keys its cache by the resolved address, context, and provider-key revision so a Settings change is visible immediately.

### Model catalog

[[src/_elysia/app/src/provider-models.ts#ProviderModelCatalog]] caches the model list for [[src/_elysia/app/src/provider-models.ts#PROVIDER_MODEL_CACHE_TTL_MS]] so the cockpit can list models without re-querying every request.

#### Cached model catalog

[[src/_elysia/app/src/provider-models.ts]] caches each provider model list for a short TTL, shares one in-flight discovery between callers and lets a manual refresh bypass the cache once.

### Prompt budget

[[src/_elysia/app/src/prompt-budget.ts#promptBudgetView]] reports the bounded prompt budget ([[src/_elysia/app/src/prompt-budget.ts#MAX_PROMPT_BUDGET_TURNS]]) the session loop enforces.

#### Prompt budget view

[[src/_elysia/app/src/prompt-budget.ts]] projects the most recent provider turns into a bounded prompt-budget review, capping sections, ids and string lengths.

## Server evidence

Validity readouts project the same evidence artifacts the CLI verifies.

[[src/_elysia/app/src/baseline-evidence.ts#BASELINE_ARTIFACT_PATH]] and [[src/_elysia/app/src/lens-evidence.ts#LENS_ARTIFACT_PATH]] name the baseline and counterfactual-lens artifacts, [[src/_elysia/app/src/lens-evidence.ts#buildLensEvidence]] folds lens results, and [[src/_elysia/app/src/validity-summary.ts#ValiditySummaryInput]] assembles the summary with its security boundary. [[src/_elysia/app/src/benchmark.ts]] holds the benchmark readout helpers.

### Baseline evidence

[[src/_elysia/app/src/baseline-evidence.ts#BASELINE_ARTIFACT_PATH]] names the committed baseline artifact and [[src/_elysia/app/src/baseline-evidence.ts#BASELINE_SEED_DIGEST_SCHEME]] the seed digest scheme shown with it.

#### Baseline evidence view

[[src/_elysia/app/src/baseline-evidence.ts]] puts the committed baseline claim beside its honest recompute state: unrerun fields read `not-recomputed`, seeds travel only as one-way digests, and the projection verifies those digests against the committed seeds and publishes the committed input's canonical content digest.

### Lens evidence

[[src/_elysia/app/src/lens-evidence.ts#buildLensEvidence]] folds the counterfactual-lens artifact ([[src/_elysia/app/src/lens-evidence.ts#LENS_ARTIFACT_PATH]]) into the readout the dashboard renders.

#### Lens artifact readout

[[src/_elysia/app/src/lens-evidence.ts]] reads the committed lens counterfactual artifact and reconciles each value it can prove, marking unsupported claims rather than recomputing deltas it cannot derive. Its seeds are committed fixture identifiers (`fixture-public`), shown raw because they are not run seeds.

### Validity summary and benchmark readout

[[src/_elysia/app/src/validity-summary.ts#ValiditySummaryInput]] assembles the validity summary together with its security boundary ([[src/_elysia/app/src/validity-summary.ts#ValiditySecurityBoundary]]), and [[src/_elysia/app/src/benchmark.ts]] holds the benchmark readout helpers.

#### Validity summary

[[src/_elysia/app/src/validity-summary.ts]] assembles the validity summary, security boundary, evidence completeness and release gate rows from a run manifest and archive flags.

#### Benchmark entry re-export

[[src/_elysia/app/src/benchmark.ts]] re-exports the FarmBench public API, making [[src/farmbench/index.ts]] the server's only benchmark entry point and keeping deep imports out of the dashboard.

## Protocol and errors

[[src/_elysia/app/src/protocol.ts]] is the single source of HTTP and SSE payload shapes. Every JSON envelope carries `kind` and `schemaVersion: 1`; errors carry a `requestId` and one code from a closed union.

Runtime request validation uses TypeBox schemas from the same file, including the closed job-request union and the twelve-call turn submission. [[src/_elysia/app/src/errors.ts]] maps each error code to an HTTP status, defines [[src/_elysia/app/src/errors.ts#ApiError]], and converts unknown throws into safe envelopes without stack traces. [[src/_elysia/app/src/request.ts]] enforces the JSON content type, the 1 MB body limit, single JSON parsing, and bounded query values. Request ids are attached by [[src/_elysia/app/src/ids.ts#ensureRequestId]].

### Protocol shapes

[[src/_elysia/app/src/protocol.ts]] is the single source of HTTP and SSE payload shapes: every envelope carries `kind` and `schemaVersion: 1`, and TypeBox schemas validate the closed job-request union and turn submissions.

#### Protocol schemas

[[src/_elysia/app/src/protocol.ts]] is the single source of HTTP and SSE payload shapes: versioned envelopes, the closed error-code union and TypeBox schemas for job requests, turns, sessions and previews.

### OpenAPI contract

The dashboard publishes a machine-readable OpenAPI document derived from the same schemas that validate requests, with no interactive docs UI.

[[src/_elysia/app/src/app.ts#createServerApp]] mounts `@elysia/openapi` at `/api/openapi` with `provider: null`, so only the spec JSON is served (at `/api/openapi/json`); the docs UI is disabled because the CSP set by [[src/_elysia/app/src/plugins/security.ts#securityPlugin]] allows no third-party script. The route sits behind operator auth like every `/api` route except `/api/health`.

Routes declare request schemas in Elysia route options, sourced from [[src/_elysia/app/src/protocol.ts]]: bodies such as [[src/_elysia/app/src/protocol.ts#JobRequestSchema]], [[src/_elysia/app/src/protocol.ts#CreateSessionRequestSchema]], [[src/_elysia/app/src/protocol.ts#TurnSubmissionSchema]], [[src/_elysia/app/src/protocol.ts#AdvanceRequestSchema]], [[src/_elysia/app/src/protocol.ts#PreviewRequestSchema]] and [[src/_elysia/app/src/protocol.ts#ProviderKeySetSchema]], plus params and query schemas. Query schemas stay open and add no numeric bounds where a handler clamps the value itself, so the document never turns a tolerated input into a rejection.

[[src/_elysia/app/src/errors.ts#toApiError]] maps Elysia's `ValidationError` and `ParseError` to `BAD_REQUEST`: validation details are bounded to ten `{ path, message }` fields, and a parse failure reports only that the body could not be parsed.

[[src/_elysia/app/scripts/export-openapi.ts]] assembles the real app without listening, requests only the spec route and writes [[src/_astro/src/api/openapi.json]] (currently 38 paths and 45 operations). The Astro client generates its typed API surface from that file through [[src/_astro/openapi-ts.config.ts]].

### Error mapping

[[src/_elysia/app/src/errors.ts#ApiError]] maps each closed error code to an HTTP status and converts unknown throws into safe envelopes carrying a `requestId`, never a stack trace.

#### API errors

[[src/_elysia/app/src/errors.ts]] maps each closed error code to an HTTP status, builds success and error envelopes, and converts unknown throws into safe responses that never carry a stack trace.

### Request parsing and ids

[[src/_elysia/app/src/request.ts]] enforces the JSON content type, the 1 MB body limit, single parsing and bounded query values; [[src/_elysia/app/src/ids.ts#ensureRequestId]] attaches the request id.

#### Request parsing

[[src/_elysia/app/src/request.ts]] enforces the JSON content type, the 1 MB body limit, single parsing and bounded query values before any handler sees a payload.

#### Request ids

[[src/_elysia/app/src/ids.ts]] creates and remembers one request id per incoming request, so envelopes, logs and SSE frames agree on the same correlation id.

## Path safety and redaction

[[src/_elysia/app/src/run-ref.ts#encodeRunRef]] and [[src/_elysia/app/src/run-ref.ts#decodeRunRef]] carry run identities as base64url JSON. Segments reject separators, dot segments, control characters, empty values, and overlong values; [[src/_elysia/app/src/run-ref.ts#assertContained]] rejects paths outside a root.

[[src/_elysia/app/src/paths.ts#resolveRunDirectory]] canonicalizes an identity through `runDirectoryPath` and re-checks containment. `listRunIdentities` and `listSeasonIds` enumerate the data directory without accepting client paths: they decode `~`-prefixed directory names with `decodeURIComponent`, validate each decoded segment, and skip entries that do not resolve back to the same directory.

[[src/_elysia/app/src/redact.ts#configView]] exposes provider key state as configured flags, last-four masks, and sources but never key values. Manifest, score, season-attempt, leaderboard, and provenance projections drop seeds, archive paths, and unlisted provenance fields.

### Run references

[[src/_elysia/app/src/run-ref.ts#encodeRunRef]] and [[src/_elysia/app/src/run-ref.ts#decodeRunRef]] carry run identities as base64url JSON, rejecting separators, dot segments, control characters, empty and overlong values; [[src/_elysia/app/src/run-ref.ts#assertContained]] rejects paths outside a root.

#### Run reference codec

[[src/_elysia/app/src/run-ref.ts]] carries run identities as base64url JSON, rejects separators, dot segments, control characters and overlong segments, and asserts path containment.

### Path containment

[[src/_elysia/app/src/paths.ts#resolveRunDirectory]] canonicalizes an identity through `runDirectoryPath` and re-checks containment; `listRunIdentities` and `listSeasonIds` enumerate the data directory without accepting client paths.

Listing decodes `~`-prefixed directory names with `decodeURIComponent`, validates each decoded segment, and drops entries that do not resolve back to the same directory.

#### Run and season paths

[[src/_elysia/app/src/paths.ts]] canonicalizes a run identity and re-checks containment, enumerates run and season ids without accepting client paths (decoding `~`-prefixed directory names with `decodeURIComponent`), and offers safe JSON reads and path redaction.

### Redaction

[[src/_elysia/app/src/redact.ts#configView]] exposes provider configured booleans but never key values, and manifest, score, season, leaderboard and provenance projections drop seeds, archive paths and unlisted provenance fields.

#### Projection redaction

[[src/_elysia/app/src/redact.ts]] projects config, manifests, scores, seasons and leaderboards for the browser: provider keys become configured flags and masks, while seeds, archive paths and unlisted provenance fields are dropped.

## Provider keys

Provider credentials are editable from Settings, stored on the server, masked in the browser, and passed to new jobs.

[[src/_elysia/app/src/provider-keys.ts#ProviderKeyStore]] seeds from `OPENROUTER_API_KEY` and `OPENCODE_API_KEY`, persists dashboard edits to `provider-keys.json` in the data directory with owner-only permissions, and records deletions so a stale environment variable cannot restore a removed key. [[src/_elysia/app/src/routes/config.ts#createConfigRoutes]] serves `PUT` and `DELETE /api/config/provider-keys/:provider`; rejected keys produce a bounded API error and the full value never crosses the API boundary. [[src/_elysia/app/src/jobs/environment.ts#childEnvironment]] receives the store's environment so queued and running jobs use the current keys, [[src/_elysia/app/src/routes/models.ts#createModelRoutes]] builds discovery settings from the same store, and [[src/_elysia/app/src/routes/jobs.ts#createJobRoutes]] rejects key-backed providers without a stored credential. The store's live secret list feeds logger redaction, so a key added at runtime is redacted from server logs too.

## Read-only evidence routes

[[src/_elysia/app/src/routes/config.ts#createConfigRoutes]] serves `/api/health`, `/api/config`, and `/api/catalog`. The catalog view reports tool and domain counts from the registry plus catalog counts and the bundle content hash.

[[src/_elysia/app/src/routes/runs.ts#createRunRoutes]] serves the runs list with filters and pagination, run detail, replay frames and single-frame state, frame diffs, timeline, report, transcript, and a read-only verification action. Run stores are opened through `inspectRun` with `readonly: true`; replay pages come from snapshot metadata, and the state view adds the engine observation plus bounded ledger and event evidence. Verification reuses `verifyRunManifest` and `verifyRunArchiveManifest`. `/api/compare` aligns two runs by day and returns NAV/cash series plus a seed-commitment match boolean without exposing either seed. `POST /api/runs/:runRef/mismatch-report` persists a mismatch receipt under `dataDir/mismatch-reports/` keyed by run identity, outside the sealed run directory so the archive hash stays unchanged.

[[src/_elysia/app/src/routes/seasons.ts#createSeasonRoutes]] serves season lists and details from sealed manifests, a projected leaderboard, a projected report, the progress journal, and a progress SSE stream with stable line-index event ids. Manifest reads disable archive verification and allow unsealed legacy bundles for read-only browsing. AI season leaderboards filter out any attempt whose provider is `human`.

Route modules live under [[src/_elysia/app/src/routes]].

### Configuration and model routes

[[src/_elysia/app/src/routes/config.ts#createConfigRoutes]] serves `/api/health`, `/api/config`, `/api/catalog` and the provider-key views, and `routes/models.ts` serves the cached model catalog.

#### Config and catalog routes

[[src/_elysia/app/src/routes/config.ts]] serves health, config, catalog and provider-key views, validating every mutation against the protocol schemas.

#### Model discovery routes

[[src/_elysia/app/src/routes/models.ts]] serves the cached provider model catalog with a discovery timeout and a refresh cooldown, so a hanging provider cannot stall the picker.

### Run, season and lens routes

[[src/_elysia/app/src/routes/runs.ts#createRunRoutes]] serves runs, replay frames, diffs, timeline, report, transcript, verification and compare; [[src/_elysia/app/src/routes/seasons.ts#createSeasonRoutes]] serves sealed season manifests, leaderboard, report and progress SSE; `routes/lenses.ts` serves read-only lens evidence.

#### Run evidence routes

[[src/_elysia/app/src/routes/runs.ts]] serves the run list, detail, replay frames, diffs, timeline, report, transcript, verification and compare, opening run stores read-only and never exposing a seed.

#### Season evidence routes

[[src/_elysia/app/src/routes/seasons.ts]] serves sealed season manifests, a projected leaderboard and report, and a progress SSE stream with stable line-index event ids.

#### Lens evidence routes

[[src/_elysia/app/src/routes/lenses.ts]] serves the committed lens artifact read-only; there is deliberately no replay endpoint, because replay belongs to the CLI.

## Jobs and live events

[[src/_elysia/app/src/jobs/kinds.ts#buildJobCommand]] maps the closed request union to a FarmBench CLI argv array. Season jobs with an explicit season id tail `progress.jsonl` and publish attempt counts.

No shell, glob, or client path is involved; the data directory is added as an explicit flag and environment value.

The bounds shared by the job-request schemas and the cockpit form, such as [[src/farmbench/providers/job-limits.ts#JOB_DAYS_MAX]] and [[src/farmbench/providers/job-limits.ts#SESSION_SPAN_DAYS]], live in [[src/farmbench/providers/job-limits.ts]] so the browser and server agree on job limits without importing the protocol.

[[src/_elysia/app/src/jobs/registry.ts#JobRegistry]] owns bounded job records (the newest [[src/_elysia/app/src/jobs/persistence.ts#MAX_PERSISTED_JOBS]] = 50 retained), a 500-event ring, a 5000-line/2 MB log ring, status transitions, cancellation requests, and subscriber fan-out. [[src/_elysia/app/src/jobs/runner.ts#JobRunner]] enforces the concurrency and queue caps, spawns children with `Bun.spawn`, inherits only an allowlisted environment, pumps stdout/stderr, parses optional progress lines, and escalates cancellation from `SIGTERM` to `SIGKILL`.

[[src/_elysia/app/src/routes/jobs.ts#createJobRoutes]] exposes start, list, detail with logs, cancel, and an SSE stream that replays missed events by `Last-Event-ID`. [[src/_elysia/app/src/sse.ts#SseStream]] implements event framing, heartbeats, a replay ring, and byte-budgeted slow-client closure.

Job modules live under [[src/_elysia/app/src/jobs]].

### Job commands and environment

[[src/_elysia/app/src/jobs/kinds.ts#buildJobCommand]] maps the closed request union to a CLI argv array with no shell or glob, and `jobs/environment.ts` builds the allowlisted child environment.

#### Job command builder

[[src/_elysia/app/src/jobs/kinds.ts]] maps the closed job-request union to a FarmBench CLI argv array with no shell, glob or client path, and summarizes it for the job record.

#### Child environment allowlist

[[src/_elysia/app/src/jobs/environment.ts]] builds the child environment from an allowlist of prefixes and keys, layers dashboard-managed provider keys on top and passes the data directory explicitly.

### Job registry and runner

[[src/_elysia/app/src/jobs/registry.ts#JobRegistry]] owns bounded records (newest [[src/_elysia/app/src/jobs/persistence.ts#MAX_PERSISTED_JOBS]] = 50 retained), a 500-event ring, a 5000-line/2 MB log ring and subscriber fan-out; [[src/_elysia/app/src/jobs/runner.ts#JobRunner]] enforces concurrency caps, spawns `Bun.spawn` children and escalates cancellation from `SIGTERM` to `SIGKILL`.

#### Job registry

[[src/_elysia/app/src/jobs/registry.ts]] owns bounded job records, the event and log rings, status transitions, cancellation requests and subscriber fan-out for SSE.

#### Job runner

[[src/_elysia/app/src/jobs/runner.ts]] enforces concurrency and queue caps, spawns CLI children with `Bun.spawn`, pumps their output, tails season progress and escalates cancellation from `SIGTERM` to `SIGKILL`.

### Job persistence and progress

[[src/_elysia/app/src/jobs/persistence.ts#JOB_HISTORY_FILE]] bounds the reloaded job records across restarts to the newest [[src/_elysia/app/src/jobs/persistence.ts#MAX_PERSISTED_JOBS]] = 50, and [[src/_elysia/app/src/jobs/progress-tailer.ts#tailSeasonProgress]] follows a season's `progress.jsonl` into attempt counts.

#### Job history persistence

[[src/_elysia/app/src/jobs/persistence.ts]] writes and reloads the bounded job history across restarts, retaining the newest [[src/_elysia/app/src/jobs/persistence.ts#MAX_PERSISTED_JOBS]] = 50 records but not logs, so the jobs list survives a server restart without growing without bound.

#### Season progress tailer

[[src/_elysia/app/src/jobs/progress-tailer.ts]] follows a season's `progress.jsonl` while a season job runs and publishes attempt counts until the season reaches a terminal status.

### Job routes

[[src/_elysia/app/src/routes/jobs.ts#createJobRoutes]] exposes start, list, detail with logs, cancel and an SSE stream that replays missed events by `Last-Event-ID`.

#### Job HTTP routes

[[src/_elysia/app/src/routes/jobs.ts]] exposes start, list, detail with logs, cancel and an SSE stream that validates the request union and replays missed events by `Last-Event-ID`.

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

#### Human provider

[[src/_elysia/app/src/sessions/human-provider.ts]] implements `ProviderAdapter` over the live session: it builds a turn context, waits for an HTTP submission and returns it with zero tokens and human latency.

#### Turn queue

[[src/_elysia/app/src/sessions/turn-queue.ts]] holds at most one pending turn per session, resolves it on submission and rejects stale or duplicate submissions with a conflict error.

### Session manager

[[src/_elysia/app/src/sessions/manager.ts#HumanSession]] owns one session per run identity: creation, background `runProviderDay`, turn recording, finalization, recovery as paused, resume, and practice branching.

#### Session manager and human session

[[src/_elysia/app/src/sessions/manager.ts]] owns human sessions per run identity: creation, background day driving, turn recording, finalization, paused recovery, resume, practice branching and the inbox/index records.

### Observation and desks

[[src/_elysia/app/src/sessions/observation.ts]] builds the bounded, redacted desk projections, with [[src/_elysia/app/src/sessions/observation.ts#redactSeeds]] dropping only RNG seed keys via [[src/_elysia/app/src/sessions/observation.ts#isRngSeedKey]]; `sessions/memory-desk.ts` adds the farm-memory desk.

#### Turn observation

[[src/_elysia/app/src/sessions/observation.ts]] builds the bounded, redacted desk projections of the public observation for a turn context, dropping only RNG seed keys so player-managed seed state survives.

#### Memory desk

[[src/_elysia/app/src/sessions/memory-desk.ts]] projects the run's bounded memory notebook, archive page and scratchpad for the Info desk, capping entries and value length.

### Records and leaderboard

`sessions/records.ts` indexes record id links for the office, and [[src/_elysia/app/src/sessions/leaderboard.ts#buildHumanLeaderboard]] builds the local human board from result cards plus the index, excluding practice records.

#### Entity records

[[src/_elysia/app/src/sessions/records.ts]] walks farm state into bounded entity records with id links and carriers, skipping ledger, event and memory bulk so the office can show relations without bloating.

#### Human leaderboard

[[src/_elysia/app/src/sessions/leaderboard.ts]] builds the local human board from result cards plus the autonomy index, excluding practice records and reporting medians.

### Preview and tools

[[src/_elysia/app/src/sessions/preview-details.ts#previewDetails]] shapes dry-run previews and [[src/_elysia/app/src/sessions/tools.ts#listToolViews]] lists available tools from the public registry function rather than a server-side reimplementation.

#### Preview details

[[src/_elysia/app/src/sessions/preview-details.ts]] flattens a preview payload into bounded scalar detail rows, skipping seed keys and capping depth, keys, strings and array entries.

#### Tool views

[[src/_elysia/app/src/sessions/tools.ts]] lists available tools from the public registry function, filtered by domain, phase and availability, rather than a server-side reimplementation.

### Session routes

[[src/_elysia/app/src/routes/sessions.ts#createSessionRoutes]] exposes creation, listing, detail, turn submission, advance, preview, tools, history, stop, resume, branch, session SSE and the human leaderboard.

#### Session HTTP routes

[[src/_elysia/app/src/routes/sessions.ts]] exposes session creation, listing, detail, turn submission, advance, preview, tools, history, stop, resume, branch, SSE and the human leaderboard.

## Verification

Server sources typecheck under [[src/_elysia/app/tsconfig.json]]. `astro check` typechecks the Astro pages and React islands, and `astro build` compiles every page into static output for the Elysia static server.

Server unit tests cover protocol validation, run-reference safety, redaction, provider-key storage and routes, and serve-argument parsing. Web unit tests cover query-param routing and the session reducer. The web build and `astro check` require the Astro dependencies already declared in [[src/_astro/package.json]].
