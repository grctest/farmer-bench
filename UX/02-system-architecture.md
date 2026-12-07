# System architecture

This document describes how the dashboard, server, human session, and web client fit into FarmBench without disturbing the simulation architecture.

## 1. Architectural constraints

The existing layering gate is authoritative. From `scripts/check-architecture.ts:113` and `src/farmbench/core/layer-table.ts`, the order is:

```text
core < catalog < engine < {tools, runner} < {providers, season} < {cli, public}
```

Rules that shape this plan:

- The Elysia server lives in its own project at `src/_elysia/app`, outside `src/farmbench`. It accesses the benchmark through the public surface (`src/farmbench/index.ts` and the exported CLI/library functions) and must not reach into private modules.
- The Astro client lives in its own project at `src/_astro` and has no direct dependency on benchmark source. It talks to Elysia over HTTP and SSE.
- Do not add a new top-level layer. `core/layer-table.ts` has a pinned fingerprint checked by `assertArchitectureTableParity`; the separate projects do not change the table.
- `src/_astro/**` and `src/_elysia/**` are outside `src/farmbench` and therefore outside the architecture gate. Exclude both from the root gate, tsconfig, and lint scope; each project owns its own tsconfig and checks.
- Persistence and validity are cross-cutting leaf consumers. Elysia may read them through the public API; they must not import Elysia.
- No benchmark logic belongs in the server. It validates, delegates, streams, and presents.
- Compartmentalization: component, HTML, and UI state logic stay in `src/_astro`; API, benchmark access, jobs, and sessions stay in `src/_elysia/app`; benchmark rules stay in `src/farmbench`.

## 2. High-level shape

```text
Browser (Astro pages + React islands + shadcn/ui)
  |  fetch / SSE (@nanostores/query for server state)
  v
Elysia app on Bun  (src/_elysia/app/src)
  |-- imports -------------> src/farmbench public API (engine, runner, season, persistence)
  |-- read-only views ----> persistence -> run store / manifests / archives
  |-- config/catalog -----> settings, catalog loader
  |-- AI jobs ------------> child process: farmbench run / season
  |-- human sessions -----> season/attempt -> providers/session -> dispatcher
  |-- progress -----------> season progress.jsonl, job stdout, session events
  v
SSE / JSON responses back to the browser
```

Astro serves and hot-reloads the web app in development and proxies `/api` to the
Elysia process; in production Elysia serves Astro's static build through
`@elysia/static`. One `bun run dev` command starts both via `concurrently`. Astro
emits static output, so no Astro adapter for Bun is needed.

The browser never touches the filesystem or the engine. The server is the only process that resolves paths, opens stores, or spawns jobs. The data directory remains the source of truth; the server holds only ephemeral registries for jobs, sessions, and SSE subscribers.

## 3. Module layout

### 3.1 Server modules

```text
src/_elysia/app/src/
  serve.ts              # runServeCommand: parse flags, load settings, start/stop server
  app.ts                # createServerApp(): Elysia instance, route plugins, lifecycle
  protocol.ts           # shared request/response/event types and validators (no node imports)
  errors.ts             # ApiError taxonomy, Elysia onError mapping, envelope helpers
  request.ts            # method, body size, content type, JSON parsing, request ids
  paths.ts              # identity parsing, run reference encoding, data-dir containment
  redact.ts             # settings/run/result views that never expose secrets or raw seeds publicly
  sse.ts                # SSE writer, heartbeats, per-client queues, Last-Event-ID replay
  plugins/
    security.ts         # derive hooks: Host/Origin checks, @elysia/jwt verification, security headers
    static.ts           # @elysia/static staticPlugin for src/_astro/dist with indexHTML fallback
  routes/
    config.ts           # GET /api/config, GET /api/catalog
    runs.ts             # list/detail/replay/timeline/report endpoints
    seasons.ts          # season report/leaderboard/progress endpoints
    jobs.ts             # start/list/get/cancel/log streaming
    sessions.ts         # human session lifecycle, turn submission, tools, preview
    events.ts           # SSE endpoints for jobs and sessions
  jobs/
    registry.ts         # bounded in-memory job registry
    runner.ts           # child-process spawn, output ring buffer, cancel, exit handling
    kinds.ts            # closed union of supported job kinds and argv builders
  sessions/
    manager.ts          # bounded session registry, ownership, idle handling
    human-provider.ts   # ProviderAdapter backed by a turn queue
    copilot-provider.ts # AI proposal plus human approval
    switchable.ts       # optional mid-run autonomy switching (practice only)
    turn-queue.ts       # pending turn state machine, timeouts, abort handling
    observation.ts      # structured turn context from ToolSession
    tools.ts            # available tool views and schema projection
    leaderboard.ts      # human-only board builder and filters
```

Every file stays under the 1500-line file cap and the 800-line function cap. Large domains (tools, replay, forms) are split by responsibility rather than by line count.

### 3.2 Web modules

```text
src/_astro/
  astro.config.mjs        # Tailwind Vite plugin, /api proxy, static output
  components.json         # shadcn configuration: style base-rhea, Base UI, Tailwind v4
  package.json            # Astro 7.x, shadcn, nanostores, Recharts, Shiki
  package-lock.json
  public/                 # unprocessed static assets
  src/
    pages/                # Astro file-based routing (index.astro exists)
      index.astro         # overview
      runs.astro          # runs list; detail via ?run=<runRef>&tab=
      seasons.astro       # season list; detail via ?season=<id>&tab=
      play.astro          # play; session via ?session=<id>
      jobs.astro          # jobs list; detail via ?job=<id>
      compare.astro
      settings.astro
    layouts/
      AppShell.astro      # header, nav, event rail
    components/
      ui/                 # shadcn-generated primitives (already scaffolded)
      layout/
      forms/
      farm/
      replay/
      season/
      play/
    islands/              # React islands hydrated from the pages
      RunsScreen.tsx
      RunDetail.tsx
      SeasonsScreen.tsx
      PlayScreen.tsx
      JobsScreen.tsx
      CompareScreen.tsx
      SettingsScreen.tsx
    hooks/                # existing template hooks (use-mobile, use-highlighted-code)
    api/
      client.ts
      queries.ts          # @nanostores/query stores
      types.ts            # type-only import of the server protocol
      sse.ts
    state/
      session-state.ts    # pure reducer for live events
      ui-state.ts         # @nanostores/persistent for display preferences
    lib/
      utils.ts            # existing cn() helper
      route-query.ts      # parse and serialize dynamic ids in query params
    styles/
      global.css          # existing Tailwind entry, shadcn tokens, Inter font
```

The initialized Astro project already provides the shadcn `base-rhea` primitives in
`src/components/ui`, the Tailwind entry at `src/styles/global.css`, the `@/*`
alias, and the nanostores state packages. Add `@astrojs/react` so the `.tsx`
primitives can hydrate as islands; the template does not include it yet.

Astro's file-based pages own routing. The data directory is not known at build
time, so dynamic identities (`runRef`, season id, session id, job id) travel in
query parameters and are parsed by `route-query.ts`; the page shell stays static
while a React island renders the detail. Interactive regions are React islands
hydrated with `client:load` or `client:visible`, and the rest of the page is
static HTML. `astro build` emits `src/_astro/dist`, which Elysia serves with
`staticPlugin` from `@elysia/static`; `indexHTML: true` covers unknown non-API
paths.

### 3.3 Shared types

`src/_elysia/app/src/protocol.ts` is the single source of truth for HTTP and SSE payloads. It must:

- contain only pure TypeScript and TypeBox schemas, with no `node:` or `bun:` imports;
- be importable by both the server and the Astro app as a type-only dependency;
- carry `schemaVersion: 1` on every envelope;
- use discriminated unions for events and errors.

The Astro tsconfig maps a path alias to this one file and imports it with `import type`. No server runtime code is bundled into the client.

## 4. Process model

### 4.1 The server process

One Bun process owns:

- the HTTP listener;
- the job registry and child processes;
- the session registry and human turn queues;
- SSE subscriber queues.

It does not own the engine state for AI jobs. Those run in child processes so a crash, a runaway provider, or a long season cannot take down the dashboard.

### 4.2 AI jobs as child processes

AI runs and seasons are spawned as:

```text
bun <repo>/src/farmbench/cli.ts run|season <validated flags>
```

Rules:

- argv is an array. Never use a shell.
- The job kind is a closed union; user input is validated into typed fields before argv construction.
- The child inherits only an allowlisted environment plus the provider variables already configured for the server.
- stdout and stderr are captured into a bounded ring buffer and streamed to SSE subscribers.
- Cancellation sends `SIGTERM` to the child process group, waits a grace period, then `SIGKILL`.
- Exit codes are mapped to `completed`, `failed`, or `canceled`; the last 200 log lines are retained after exit.

### 4.3 Human sessions in-process

Human sessions need turn-by-turn access to the live `ToolSession`, so they run in the server process. The session is isolated by:

- one session per run identity;
- a turn queue that accepts exactly one pending turn;
- bounded history and observation sizes;
- a session-level abort controller used on shutdown or explicit stop.

A human session cannot block the event loop while waiting for input: the `HumanProvider.invoke` returns a promise resolved by a later HTTP request.

### 4.4 Why not run everything as child processes?

- Human turns would require IPC for every tool call and observation.
- The existing `executeAttempt` path already assumes in-process access to the session and run store.
- The server process is local and single-user; the isolation benefit is smaller than the interaction cost.

The plan keeps AI jobs out-of-process and human sessions in-process. This split is explicit and testable.

## 5. Data flow

### 5.1 Read-only run view

1. Client requests `/api/runs`.
2. Server validates the data directory and enumerates run directories under `runs/`.
3. For each run, server reads the manifest or result card with a read-only store where needed.
4. Server returns a compact list item. No absolute path, seed, or provider key is included.
5. Client opens a run detail; server opens the store read-only, reads snapshots, and returns a page.
6. Replay pages use `openReplayCursor` with `offset` and `limit`; diffs use `diffFrames` or `diffFramesWithToolCalls`.

Read-only opens never create a database and never take the writer lock.

### 5.2 AI job

1. Client posts a validated job request.
2. Server creates a job record and spawns the child.
3. Server parses stdout lines opportunistically for JSON envelopes; it also tails the season `progress.jsonl` when a season id and data directory are known.
4. SSE subscribers receive `job_started`, `log`, `progress`, and `job_finished`.
5. On exit, the server re-scans the data directory so the run list reflects new artifacts.

The server does not parse or trust arbitrary model output as commands. Log lines are display-only.

### 5.3 Human turn

1. The attempt loop calls `HumanProvider.invoke(request)`.
2. The provider builds a `TurnContext` from the live session and publishes `turn_requested` to the session's SSE stream.
3. The browser renders the observation, tools, and round budget.
4. The user stages calls and posts them to `/api/sessions/:id/turn`.
5. The server validates the calls against the dispatcher's schema and the phase's available tools.
6. The provider resolves with a `ProviderResponse` containing the approved calls.
7. `runProviderDay` dispatches the batch, charges the round, and continues.
8. The session emits `state_changed` after the turn and `phase_advanced` when the phase closes.

### 5.4 Copilot turn

1. The copilot provider calls the configured AI adapter with the same `ProviderRequest`.
2. It publishes `proposal_ready` with the AI calls and rationale text.
3. The browser approves, edits, removes, or rejects calls.
4. The provider resolves only with the final approved batch.
5. Rejection loops back to proposal or human editing without charging an extra round, because the provider has not returned yet.

## 6. State ownership

| State | Owner | Lifetime | Persistence |
|---|---|---|---|
| Data directory contents | Filesystem | Permanent | SQLite, JSON, archives |
| Job registry | Server memory | Until server restart | Logs are ephemeral; run artifacts are durable |
| Session registry | Server memory | Until stopped or server restart | Committed run snapshots and provider turns |
| Pending turn | Session turn queue | Until resolved, canceled, or aborted | Not persisted; resume starts at the next phase |
| Browser route and form state | Browser | Tab lifetime | Optional localStorage for display preferences |
| Display preferences | Browser localStorage | Until cleared | Never contains secrets |

The rule is: anything that affects the score is durable before it is acknowledged; anything that is only UI convenience may be ephemeral.

## 7. Concurrency and locking

- A run directory has one writer lock (`acquireRunLock`). The server never opens a writer store for a run owned by a child process.
- Read-only store handles use WAL and a 5000 ms busy timeout. Read endpoints catch `SQLITE_BUSY` and return `503 run_busy` with a retry hint.
- The job registry has a configurable cap, default 2 concurrent AI jobs and 1 human session per run identity.
- SSE subscribers are capped per connection and per server. Slow clients are dropped rather than allowed to grow unbounded queues.
- Server shutdown aborts human sessions, sends termination to children, waits with a deadline, and then exits.

## 8. Dependency choices

The initialized projects already provide most of this. Reconcile rather than re-add:

Astro (`src/_astro/package.json`):

- `astro` 7.x, `tailwindcss` / `@tailwindcss/vite`, `tw-animate-css`.
- `shadcn` CLI plus `@shadcn/react`, `@base-ui/react`, `cmdk`, `lucide-react`, `class-variance-authority`, `cn`.
- `nanostores`, `@nanostores/query`, `@nanostores/persistent`, `@nanostores/async` for state and server-state caching.
- `recharts` for shadcn charts, `shiki` for code display, `date-fns`, `react-day-picker`, `embla-carousel-react`, `react-resizable-panels`, `input-otp`.
- Add `@astrojs/react` (plus `@types/react` and `@types/react-dom`) so the `.tsx` primitives hydrate as islands.

Elysia (`src/_elysia/app/package.json`):

- `elysia` (latest) and `bun-types`.
- Declare `@elysia/static` for `staticPlugin` and `@elysia/jwt` for signed bearer tokens in this project too. The root `package.json` already has both, but the Elysia app has its own `bun.lock` and should not rely on root resolution.
- Benchmark code comes from `src/farmbench` through the public API; existing `@sinclair/typebox` and `ajv` are used for protocol validation.
- No websocket library; Bun's SSE via `ReadableStream` is enough.

Root tooling:

- `concurrently` so one `bun run dev` starts Elysia and the Astro dev server.
- Optional `happy-dom` and `@testing-library/react` only if island component tests are added later.

`src/_elysia/app` uses `bun install` and `bun.lock`; `src/_astro` currently uses npm and `package-lock.json`. The security gate must audit both lockfiles, and new packages must pass it before merging.

## 9. Build and serve

- Web build: `astro build` in `src/_astro/` emits static HTML, islands, and hashed assets to `src/_astro/dist`.
- `src/_astro/dist/` is gitignored. Astro generates the HTML; there is no hand-written `index.html`.
- The Elysia entry registers `staticPlugin({ assets: 'src/_astro/dist', prefix: '/', indexHTML: true })` from `@elysia/static`, with a no-cache policy for HTML. `farmbench serve` remains a thin alias that launches this app; `bun run serve` in the root or Elysia project is authoritative.
- In development, one `bun run dev` runs `concurrently` over the Elysia server and `astro dev`; Astro proxies `/api` to Elysia. No second terminal.
- No Astro adapter for Bun is configured: Astro stays static and Elysia serves the output.
- The server refuses to start with a clear message if `src/_astro/dist/index.html` is missing, unless `--api-only` is passed.

## 10. Error model

All API errors use one envelope:

```ts
interface ApiErrorEnvelope {
  kind: 'api_error';
  schemaVersion: 1;
  requestId: string;
  code: ApiErrorCode;
  message: string;
  details?: Record<string, unknown>;
}
```

`ApiErrorCode` is a closed union: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RUN_BUSY`, `RUN_INVALID`, `STORE_SCHEMA`, `JOB_LIMIT`, `SESSION_LIMIT`, `TURN_INVALID`, `TURN_CONFLICT`, `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`, `INTERNAL`.

Internal errors log the full cause server-side and return a generic message plus request id. Stack traces never cross the API boundary.

## 11. Observability

- Every request gets a request id, returned in the envelope and logged.
- Server logs use `createLogger` with configured provider secrets redacted.
- Job logs keep the child's own structured lines, with a bounded ring buffer.
- Session events are recorded in the run store as provider turns when possible, so replay and narrative see them.
- Metrics are local counters exposed at `/api/health`: uptime, jobs, sessions, SSE clients, memory.

## 12. Extensibility

- New read views are new route modules plus protocol types; no server core changes.
- New job kinds are entries in the closed union and argv builder.
- New autonomy modes implement the same provider contract or wrap an existing adapter.
- New UI screens are route entries and components; they consume the protocol, not server internals.

This keeps the dashboard a surface over FarmBench rather than a second implementation of it.
