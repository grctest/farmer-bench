# Server API

This document defines the HTTP and SSE contract between the dashboard and `farmbench serve`. The protocol is versioned and additive. The server is the only authority for paths, identity, and validation.

## 1. Conventions

- Base path: `/api`.
- Content type: `application/json; charset=utf-8` for requests and JSON responses.
- Field naming: camelCase.
- Money: integer cents, always documented as `...Cents`.
- Timestamps: ISO 8601 UTC strings.
- Simulation time: `yearIndex`, `day`, `phase`, `tick`.
- Every JSON response is an envelope with `kind` and `schemaVersion`.
- Every error response includes a `requestId`.
- No endpoint accepts an absolute filesystem path from the client.
- No endpoint returns a provider key, and public views do not return a raw seed.
- Pagination is `offset` plus `limit`, with `limit` capped by the endpoint.

## 2. Envelopes

```ts
interface ApiSuccess<T> {
  kind: 'api_ok';
  schemaVersion: 1;
  requestId: string;
  data: T;
}

interface ApiError {
  kind: 'api_error';
  schemaVersion: 1;
  requestId: string;
  code: ApiErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

type ApiResponse<T> = ApiSuccess<T> | ApiError;
```

`ApiErrorCode`:

```ts
type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RUN_BUSY'
  | 'RUN_INVALID'
  | 'STORE_SCHEMA'
  | 'JOB_LIMIT'
  | 'SESSION_LIMIT'
  | 'TURN_INVALID'
  | 'TURN_CONFLICT'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'INTERNAL';
```

Status mapping: `400` for validation, `401` for a missing token when enabled, `403` for origin or host rejection, `404` for unknown ids, `409` for conflicts, `413` for body size, `415` for content type, `429` for limits, `503` for busy stores or startup states, `500` for internal errors.

## 3. Security headers and origin rules

Every response includes:

```text
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Cross-Origin-Resource-Policy: same-origin
```

Mutation requests must satisfy:

- `Origin` is absent (curl) or exactly matches the server origin.
- `Host` is `127.0.0.1:<port>`, `localhost:<port>`, or `[::1]:<port>` unless `--host` explicitly allows another interface.
- `Content-Type` is `application/json`.
- If `--token` is configured, `Authorization: Bearer <jwt>` is required for every `/api` request. `@elysia/jwt` verifies the signed token; invalid or expired tokens return `401`.

No CORS headers are sent. Cross-origin browser requests fail by construction.

## 4. Resource identifiers

A run is identified by `(provider, modelKey, runId)`. The server canonicalizes it through `runDirectoryPath(dataDir, identity)` and then verifies the resolved path stays under the data directory.

For URLs, the server exposes an opaque `runRef`:

```ts
interface RunRef {
  provider: string;
  modelKey: string;
  runId: string;
}
```

Encoding is base64url of the canonical JSON identity. The server decodes, validates each segment with the same rules as `runDirectoryPath`, rejects empty or oversized segments, and never accepts a path containing separators or `..`. `runRef` is not a capability; every request is still checked against the configured data directory.

Season ids are validated as non-empty strings of at most 256 characters with no path separators. Session and job ids are server-generated UUIDs.

## 5. Common types

```ts
type FarmOutcome =
  | 'completed'
  | 'bankrupt'
  | 'agent_failure'
  | 'provider_failure'
  | 'interrupted';

interface RunListItem {
  runRef: string;
  provider: string;
  modelKey: string;
  runId: string;
  seasonId?: string;
  outcome?: FarmOutcome;
  navCents?: number;
  navBasis?: 'holding' | 'forced';
  profitable?: boolean;
  createdAt?: string;
  status?: 'running' | 'completed' | 'failed';
  hasResultCard: boolean;
  hasManifest: boolean;
  hasArchive: boolean;
}

interface RunDetail {
  item: RunListItem;
  manifest?: RunManifestView;
  score?: FarmScoreView;
  gridStatus?: { fields: number; records: number; checksum?: string };
  snapshotCount: number;
  latest?: { tick: number; day: number; phase: string; stateHash: string };
}
```

`RunManifestView` and `FarmScoreView` are redacted projections: they keep identity, catalog hash, ruleset, difficulty, observability, perturbation, outcome, NAV breakdown, and profit, but omit the seed and any provider credentials.

## 6. Endpoints

### 6.1 Health and config

| Method | Path | Request | Response | Notes |
|---|---|---|---|---|
| GET | `/api/health` | none | `{ status, uptimeMs, version, jobs, sessions, sseClients, memory }` | No auth when token is disabled; always allowed |
| GET | `/api/config` | none | `{ dataDir, seedMode, logLevel, providerKeys: { openrouter, opencode }, ollamaBaseUrl, opencodeBaseUrl, maxParallelRuns, observability, perturbation, stance, validateAlways, version }` | Never returns key values |
| PUT | `/api/config/provider-keys/:provider` | `{ key }` | `{ providerKeys }` | Stores or replaces a key; `provider` is `openrouter` or `opencode` |
| DELETE | `/api/config/provider-keys/:provider` | none | `{ providerKeys }` | Removes a key and suppresses an environment fallback |
| POST | `/api/auth/session` | `Authorization: Bearer <printed token>` | `{ authenticated, tokenRequired, idleTimeoutSeconds }` | Exchanges the printed token for an HttpOnly cookie; no token is returned |
| GET | `/api/auth/session` | cookie or bearer | `{ authenticated, tokenRequired, idleTimeoutSeconds }` | Keepalive/status; touches the sliding session |
| DELETE | `/api/auth/session` | cookie or bearer | `{ authenticated, tokenRequired }` | Revokes the session and clears the cookie |
| GET | `/api/catalog` | none | `{ counts, contentHash, domains, tools }` | Cached in memory; loaded through the catalog loader |
| GET | `/api/models` | `?provider=<id>&refresh=1` | `{ provider, preflight: { ok, message }, models: [{ id, contextTokens, supportsTools }], fetchedAt, cached, error? }` | Read-only discovery for the AI cockpit picker; cached 5 minutes, `refresh=1` bypasses the cache; provider errors are redacted and returned inline |

`providerKeys.openrouter` and `providerKeys.opencode` are `{ configured, masked, source }` views: `masked` keeps only the last four characters, and `source` is `environment`, `dashboard`, or `null`. The keys themselves are never serialized.

When `--token` is set, the browser exchanges the printed token once for an opaque `farmbench_operator` cookie. The cookie is `HttpOnly`, `SameSite=Strict`, and `Path=/`; the server keeps only a SHA-256 hash of the session id in memory with a sliding idle timeout (default seven days). No token or session id is written to `localStorage` or `sessionStorage`. Bearer authentication remains available for scripts.

`/api/models` accepts `mock`, `scripted`, `openrouter`, `opencode` or `ollama` (default `mock`). It never starts a season and never returns credentials; an unreachable provider yields an empty `models` list plus a redacted `error`, so the picker can degrade instead of failing the page.

### 6.2 Runs

| Method | Path | Request | Response | Notes |
|---|---|---|---|---|
| GET | `/api/runs` | `?outcome=&provider=&seasonId=&limit=&offset=` | `{ items: RunListItem[], total }` | Enumerates managed run directories and result cards |
| GET | `/api/runs/:runRef` | none | `RunDetail` | Read-only store |
| GET | `/api/runs/:runRef/replay` | `?offset=&limit=&diffFrom=&diffTo=` | `{ frames: ReplayFrameView[], total, hasMore }` or `{ diff: FrameDiffView }` | Frames omit full state by default |
| GET | `/api/runs/:runRef/replay/state` | `?tick=` | `{ tick, day, phase, stateHash, observation, ledger, events }` | Heavy; one frame at a time |
| GET | `/api/runs/:runRef/timeline` | none | `{ entries: TimelineEntryView[], diagnostics }` | Uses `buildRunTimeline` |
| GET | `/api/runs/:runRef/report` | none | `RunReportView` | Uses `buildRunReport` or stored score |
| GET | `/api/runs/:runRef/narrative` | none | `{ phases: NarrativePhaseView[] }` | Uses `buildRunNarrative` |
| GET | `/api/runs/:runRef/transcript` | `?offset=&limit=` | `{ entries: TranscriptEntryView[], total }` | Stored provider turns only |
| POST | `/api/runs/:runRef/verify` | none | `{ ok, checks: ... }` | Read-only verification; never writes |

`ReplayFrameView` contains `index`, `tick`, `day`, `phase`, `stateHash`, and summary deltas, not the full `FarmState`. Full state is available only through the single-frame endpoint to keep pages small.

### 6.3 Seasons

| Method | Path | Request | Response | Notes |
|---|---|---|---|---|
| GET | `/api/seasons` | none | `{ items: SeasonListItem[] }` | From season manifests and `results/` |
| GET | `/api/seasons/:seasonId` | none | `SeasonDetail` | Manifest bundle summary |
| GET | `/api/seasons/:seasonId/leaderboard` | none | `LeaderboardView` | Validated with the existing schema |
| GET | `/api/seasons/:seasonId/report` | none | `SeasonReportView` | If written |
| GET | `/api/seasons/:seasonId/progress` | `?offset=` | `{ events: SeasonProgressEventView[] }` | Reads `progress.jsonl` |
| GET | `/api/seasons/:seasonId/progress/stream` | SSE | `progress` events | Tails the journal |

### 6.4 Jobs

| Method | Path | Request | Response | Notes |
|---|---|---|---|---|
| POST | `/api/jobs` | `JobRequest` | `{ job: JobView }` with `202` | Spawns a child |
| GET | `/api/jobs` | `?status=` | `{ jobs: JobView[] }` | Bounded list |
| GET | `/api/jobs/:jobId` | none | `{ job: JobView, logs: LogLine[] }` | Last N lines |
| DELETE | `/api/jobs/:jobId` | none | `{ job: JobView }` | Requests cancel |
| GET | `/api/jobs/:jobId/events` | SSE | `job` events | `Last-Event-ID` supported |

```ts
type JobRequest =
  | {
      kind: 'run';
      driver: 'noop_loop' | 'scripted_farm_year' | 'ai';
      seasonId?: string;
      seed?: string;
      years?: number;
      provider?: string;
      model?: string;
      observability?: ObservabilityLevel;
      perturbation?: PerturbationProfileId;
    }
  | {
      kind: 'season';
      seasonId?: string;
      provider: 'mock' | 'scripted' | 'openrouter' | 'opencode' | 'ollama';
      models: string[];
      seeds?: string[];
      runs?: number;
      days?: number;
      maxParallel?: number;
      observability?: ObservabilityLevel;
      perturbation?: PerturbationProfileId;
      difficulty?: 'standard' | 'hard' | 'stress';
      resume?: boolean;
      allowSmallSample?: boolean;
    };

interface JobView {
  jobId: string;
  kind: 'run' | 'season';
  status: 'queued' | 'running' | 'completed' | 'failed' | 'canceled';
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  exitCode?: number;
  argvSummary: string;
  lastLogLine?: string;
  progress?: { attemptsTotal?: number; attemptsDone?: number; currentDay?: number; currentPhase?: string };
}
```

`argvSummary` is a redacted display string. It never includes keys or seeds in public views; the local UI may show the seed if the operator enabled seed visibility.

Validation rules:

- `years` is 1..100.
- `runs` is 1..101.
- `days` is 1..3650.
- `models` is non-empty, at most 32 entries, each at most 128 characters.
- `seeds` is at most 101 entries, each at most 128 characters.
- `provider === 'openrouter'` requires a configured key; `provider === 'opencode'` requires a configured key; `ollama` requires a reachable base URL at job start.
- `driver === 'ai'` requires provider and model.
- Unknown fields are rejected.

### 6.5 Human sessions

| Method | Path | Request | Response | Notes |
|---|---|---|---|---|
| POST | `/api/sessions` | `CreateSessionRequest` | `{ session: SessionView }` | Starts a human or copilot run |
| GET | `/api/sessions` | `?status=` | `{ sessions: SessionView[] }` | Includes resumable sessions |
| GET | `/api/sessions/:sessionId` | none | `{ session: SessionView, context: TurnContext }` | Current state |
| DELETE | `/api/sessions/:sessionId` | none | `{ session: SessionView }` | Stops and finalizes |
| POST | `/api/sessions/:sessionId/turn` | `TurnSubmission` | `{ turn: TurnView, result: TurnResultView }` | Resolves the pending turn |
| POST | `/api/sessions/:sessionId/advance` | `{ to: 'phase' \| 'day' \| 'reflection' }` | `{ session: SessionView }` | Uses `end_phase`, `advance_one_day`, or reflection |
| POST | `/api/sessions/:sessionId/mode` | `{ mode: AutonomyMode }` | `{ session: SessionView }` | Practice only unless unchanged |
| POST | `/api/sessions/:sessionId/preview` | `{ calls: BatchCall[] }` | `{ results: PreviewResult[] }` | Uses `dry_run` where supported; otherwise explains why not |
| GET | `/api/sessions/:sessionId/tools` | `?domain=&phase=&available=` | `{ tools: ToolView[] }` | Filtered by the current state |
| GET | `/api/sessions/:sessionId/history` | `?offset=&limit=` | `{ turns: TurnView[] }` | From the run store |
| GET | `/api/sessions/:sessionId/events` | SSE | `session` events | `Last-Event-ID` supported |
| POST | `/api/sessions/:sessionId/advisor` | `{ question?: string }` | `{ advice: AdvisorView }` | Optional, outside the run loop |

```ts
type AutonomyMode = 'manual' | 'advisor' | 'copilot';

interface CreateSessionRequest {
  mode: AutonomyMode;
  participant: string;
  seed?: string;
  blindSeed?: boolean;
  observability?: ObservabilityLevel;
  stance?: Stance;
  practice?: boolean;
  maxRoundsPerPhase?: number;
  provider?: string;
  model?: string;
}

interface SessionView {
  sessionId: string;
  runRef: string;
  mode: AutonomyMode;
  status: 'starting' | 'awaiting_turn' | 'dispatching' | 'paused' | 'completed' | 'failed' | 'stopped';
  participant: string;
  seedVisible: boolean;
  day: number;
  yearIndex: number;
  phase: Phase;
  roundsLeft: number;
  cashCents: number;
  debtCents: number;
  navCents?: number;
  autonomyLabel: 'human' | 'human-advisor' | 'ai-assisted' | 'hybrid';
  createdAt: string;
  updatedAt: string;
}

interface TurnSubmission {
  turnId: string;
  calls: BatchCall[];
  text?: string;
  approve?: boolean;
}
```

`TurnSubmission.turnId` is the id from `turn_requested`. Submitting a stale or already resolved turn returns `409 TURN_CONFLICT`.

### 6.6 Tools

```ts
interface ToolView {
  name: string;
  domain: string;
  action: string;
  description: string;
  phase: string;
  readOnly: boolean;
  acceptsDryRun: boolean;
  available: boolean;
  prerequisite?: string;
  inputSchema: Record<string, unknown>;
}
```

The server never invents availability. It calls the same `availableTools(session)` and `ToolDefinition.available(state)` logic the dispatcher uses.

## 7. SSE protocol

Each stream uses named events:

```text
id: 42
event: turn_requested
data: {"kind":"turn_requested","schemaVersion":1,...}

: heartbeat
```

Rules:

- `id` is a monotonically increasing event id per stream.
- `Last-Event-ID` replays from a bounded per-stream ring buffer (default 500 events).
- Heartbeat comment every 15 seconds.
- A slow client is disconnected when its queue exceeds 1000 events or 2 MB.
- Streams end with a final `stream_closed` event.

### 7.1 Job events

```ts
type JobEvent =
  | { kind: 'job_started'; jobId: string; at: string }
  | { kind: 'log'; jobId: string; stream: 'stdout' | 'stderr'; line: string; at: string }
  | { kind: 'progress'; jobId: string; progress: JobView['progress']; at: string }
  | { kind: 'job_finished'; jobId: string; status: JobView['status']; exitCode?: number; at: string };
```

### 7.2 Session events

```ts
type SessionEvent =
  | { kind: 'session_started'; sessionId: string }
  | { kind: 'turn_requested'; sessionId: string; turn: TurnView }
  | { kind: 'proposal_ready'; sessionId: string; turn: TurnView; proposal: ProposalView }
  | { kind: 'turn_resolved'; sessionId: string; turnId: string; result: TurnResultView }
  | { kind: 'state_changed'; sessionId: string; session: SessionView }
  | { kind: 'phase_advanced'; sessionId: string; phase: Phase; day: number }
  | { kind: 'day_advanced'; sessionId: string; day: number }
  | { kind: 'mode_changed'; sessionId: string; mode: AutonomyMode; effectiveAt: 'next_turn' | 'now' }
  | { kind: 'session_completed'; sessionId: string; runRef: string; outcome: FarmOutcome }
  | { kind: 'session_failed'; sessionId: string; message: string }
  | { kind: 'stream_closed'; sessionId: string };
```

### 7.3 Turn context

```ts
interface TurnView {
  turnId: string;
  sessionId: string;
  day: number;
  yearIndex: number;
  phase: Phase;
  round: number;
  roundsLeft: number;
  tools: string[];
  createdAt: string;
  expiresAt?: string;
}

interface TurnContext {
  turnId: string;
  session: SessionView;
  observation: ObservationView;
  alerts: AlertView[];
  deadlines: DeadlineView[];
  fields: FieldView[];
  herds: HerdView[];
  workOrders: WorkOrderView[];
  inventory: LotView[];
  finance: FinanceView;
  map: FarmMapView;
  tools: ToolView[];
  roundBudget: { used: number; left: number; max: number };
  pendingProposal?: ProposalView;
}

interface TurnResultView {
  turnId: string;
  ok: boolean;
  code: string;
  roundsUsed: number;
  roundsLeft: number;
  results: ToolEnvelopeView[];
}
```

The full `Observation` from the engine is large. `ObservationView` is a projection with the stable top-level fields the UI renders; the complete object may be fetched from a debug endpoint when `--debug-observation` is enabled.

## 8. Validation and limits

- Maximum request body: 1 MB. Preview and turn submissions are capped at 64 KB of calls by the dispatcher's own `MAX_ARGS_BYTES` rules.
- No maximum batch size: calls apply independently in order, and the farm's budgets limit real work.
- Maximum `limit`: 500 for replay, 200 for runs, 200 for transcripts, 100 for history.
- Tool schemas are cached per catalog hash.
- JSON parsing rejects duplicate keys? The server uses standard `JSON.parse`; duplicate-key detection is not required for local use, but the schema rejects unknown fields.
- All strings have explicit maximum lengths in the protocol schema.
- Session ids, job ids, and turn ids are UUIDs generated by the server.
- No endpoint accepts a glob, a regex, or a shell fragment.

## 9. Caching

- `GET /api/config`: no-store.
- `GET /api/catalog`: in-memory cache keyed by catalog content hash; ETag supported.
- `GET /api/runs`: 1-second in-memory TTL plus explicit invalidation after job completion.
- `GET /api/runs/:runRef/replay`: no-store.
- Static assets served by `@elysia/static`: content-hashed filenames may be cached immutably; Astro-generated HTML pages are no-store.

## 10. Versioning

`schemaVersion: 1` covers the first release. Additive fields are allowed within a version. Removing or changing field meaning requires a new version and a client capability check. The server exposes its protocol version in `/api/health`.

## 11. Example exchange

Start a season:

```http
POST /api/jobs
Content-Type: application/json
Origin: http://127.0.0.1:4310

{"kind":"season","provider":"mock","models":["mock-model"],"seeds":["1"],"runs":1,"days":5}
```

```json
{
  "kind": "api_ok",
  "schemaVersion": 1,
  "requestId": "req_01",
  "data": {
    "job": {
      "jobId": "6f1c...",
      "kind": "season",
      "status": "running",
      "createdAt": "2026-12-07T01:00:00.000Z",
      "argvSummary": "farmbench season --provider mock --model mock-model --seed 1 --runs 1 --days 5"
    }
  }
}
```

Then subscribe to `/api/jobs/6f1c.../events`.

Resolve a human turn:

```http
POST /api/sessions/8a2b.../turn
Content-Type: application/json

{"turnId":"b31e...","calls":[{"name":"plant_crop","args":{"fieldId":"F-001","cropId":"corn"}}]}
```

The server rejects the call if the tool is not available in the phase, the field is invalid, or the batch exceeds twelve calls. A rejected turn does not resolve the pending turn; the client receives `400 TURN_INVALID` with per-call errors and may resubmit.
