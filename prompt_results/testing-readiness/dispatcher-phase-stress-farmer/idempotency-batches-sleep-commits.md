# Idempotency, batches, sleep, result codes, commits

Docs: `lat.md/tools.md#Dispatcher sessions`; `lat.md/simulation.md#Sleep and multi-day advance`; `lat.md/tool-domains.md#Result codes`.
Source: `src/farmbench/runner/dispatcher.ts`, `phase-controller.ts`, `phase-advance.ts`, `tools/tool-codes.ts`, `tools/registry-types.ts`, `runner/session-commit.ts`.

## Attempts and observed behavior (source-verified)

### Reuse callId / duplicate calls

- Content-addressed key: `content:<callId>:<canonicalHash({name,args,phase,day,yearIndex})>` or `native:<roundsUsed>:<digest>` (dispatcher.ts:922-940).
- Per-callId fingerprint map detects reuse with different args -> `VALIDATION_ERROR` `CALL_ID_CONFLICT`, `dedupe: 'conflict'`, no execution, no round charge (1012-1038).
- Exact repeat returns the cached envelope without invoking the handler or charging a round (1039-1043); batches tag replays `dedupe: 'cached'` (1848-1850).
- Dead code observed: `rememberRawCallId` writes `raw-call-id:<callId>` entries that nothing reads (909-919).

### invokeBatch with intentional failures

- Misplaced `end_phase`/`end_day` -> single `PHASE_ADVANCEMENT_NOT_FINAL` rejection (1770-1784).
- Certification exam mixed with other calls -> `VALIDATION_ERROR` `isolatedCallRequired` (1785-1798).
- Calls then run in order; a rejection does not roll back earlier calls (1809-1822). **This contradicts `lat.md/tools.md:21` ("transactionally with rollback") but matches `CHANGELOG.md` ("apply independently in order").**
- One round is charged per batch containing at least one uncached call, unless the batch advanced the phase (1823-1834). There is no per-round call-count cap, despite `lat.md/tools.md:23`.

### Excessive end-day transitions / sleep

- `parseSleepRequest` (phase-controller.ts:41-58): only a safe integer `1 < wake_in_days <= 30`; single-phase values return null and degrade to a normal advance.
- `MAX_END_DAY_TRANSITIONS = PHASES.length + 1 = 5` (phase-controller.ts:20). The `end_day` cascade breaks on bankruptcy (dispatcher.ts:1490-1492) and throws past five transitions (1494-1496) instead of spinning.
- `advanceSleepDays` rejects a cascade beyond `wakeInDays * MAX_END_DAY_TRANSITIONS` (`lat.md/runner-internals.md#Phase advancement module`), and `clampSleepToHorizon` keeps sleep inside the attempt horizon (859-871).
- Multi-day sleep advances phase-by-phase through the normal cascade, so every simulated phase still commits a snapshot and transcript.

### Result codes

`toolStatusForCode` (registry-types.ts:434-442) derives `ok`/`queued`/`partial`/`rejected`/`error`: success and informational codes are ok-ish (`QUEUED` -> queued, `PARTIAL_FILL` -> partial), harness-fault codes are `error`, and domain/boundary refusals are `rejected`. `requireToolResultCode` refuses unregistered handler codes at the dispatcher seam.

### Phase commits

`advanceInteractivePhase` -> engine `endPhase` -> tick; `commitSessionPhase` (session-commit.ts) persists the transcript slice and snapshot, merges checkpoint ids by `Math.max`, and trims the in-memory tail to 5,000. Every dispatched phase commits.

## Verdict

- idempotency: **guarded**
- batch rollback: **unguarded vs documented contract**
- sleep/transitions: **guarded**
- result codes: **guarded**
- phase commits: **guarded**
