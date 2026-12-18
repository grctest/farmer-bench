# Stage 1 — Orientation

**Question:** before the agent issues calls, do the status tools disclose session
limits, failing-batch risk and the snapshot seams?

## Contract from the docs

- `lat.md/simulation.md#Phase clock` and `lat.md/runner-internals.md#Guards, limits, and validation`:
  the dispatcher owns per-phase round budgets, the three-strike failure lock and
  the terminated-run guards.
- `lat.md/runner-internals.md#Session snapshots and perturbation`: "Batch rollback
  snapshots every mutable seam" and `snapshotSessionMutable`/`restoreSessionMutable`
  "implement transactional batches".
- `lat.md/tools.md#Dispatcher sessions`: `invokeBatch` "runs every call in a round
  independently in order, giving each call atomicity without a batch-level
  rollback" and "`restoreSessionMutable` exists but is unused by the dispatcher".
- `lat.md/invariants.md#Invariant hub`: every committed state must pass the hub.

## What works

1. **Round and phase limits are disclosed before and after every call.**
   `ToolEnvelopeBase` (`src/farmbench/runner/dispatcher.ts:319-349`) carries
   `roundsUsed`, `roundsLeft`, `phaseClosing`, `availableTools`, optional
   `advisory: ROUND_BUDGET_LOW` and optional `phaseClosed`. `get_observation`
   additionally gets `rounds {used,left,max,phase}` through
   `withObservationRounds` (`src/farmbench/tools/tool-codes.ts:111-132`), called at
   `src/farmbench/runner/dispatcher.ts:1644-1649`.
2. **Three-strike lock state is disclosed.** `sessionOperatorTelemetry`
   (`src/farmbench/runner/dispatcher.ts:611-663`) builds `phaseLocks` from
   `lockedCalls` and `failureCounts`, each row carrying the tool, failure count,
   clearing phase and expected recovery tick from `phaseLockRecovery`
   (`src/farmbench/runner/dispatcher.ts:146-155`). `get_observation` receives it.
3. **Refusals can prove "state unchanged" on the wire.** `invokeToolInternal`
   (`src/farmbench/runner/dispatcher.ts:973-994`) adds `stateHashBefore` and
   `navCentsBefore` when the call left the state untouched.
4. **Batch dedupe is visible.** Each result carries
   `dedupe: 'fresh' | 'cached' | 'conflict'` (`src/farmbench/runner/dispatcher.ts:1838-1857`),
   and a call-id conflict names both fingerprints
   (`src/farmbench/runner/dispatcher.ts:1019-1033`).

## What is broken or missing

### 1.1 No disclosure of batch atomicity, partial application or rollback

The prompt tells the model to batch calls (`src/farmbench/providers/prompt.ts:633`:
"batch reads to conserve rounds"), but nothing tells it what a batch guarantees.
`invokeBatch` (`src/farmbench/runner/dispatcher.ts:1766-1858`) applies calls one by
one; a rejected call never discards earlier calls' effects (comment at
`1810-1811`), and a thrown call aborts the remainder with no rollback. The provider
loop catches that throw and only records a harness fault
(`src/farmbench/providers/session.ts:1209-1226`).

### 1.2 The rollback witness fields are declared and consumed but never produced

`ToolFailureData` declares `rolledBack?: boolean` and `failedIndex?: number`
(`src/farmbench/runner/dispatcher.ts:369-370`), but no assignment to either field
exists anywhere in `src/farmbench` (only the declaration matches). Downstream
surfaces are already built to display them:

- `src/_elysia/app/src/sessions/manager.ts:1029,1055` reads
  `payload['rolledBack']` and forwards it into `ToolEnvelopeSummary`;
- `src/_astro/src/game/integrity-plan.ts:416-420,513-526` renders "rolled back
  (call N failed)" and "N calls committed, no rollback";
- `src/_astro/src/components/game/outcome-banner.tsx:303,376`,
  `journal-panel.tsx:359-383`, `integrity-desk.tsx:1048-1084`,
  `action-dialog.tsx:1005` and the protocol type
  `src/_elysia/app/src/protocol.ts:4809` all consume the same field.

An agent (or human) reading the UI is told a rollback happened only if the backend
sets the field; it never does.

### 1.3 Snapshot/checkpoint seams are not part of the agent-visible status

`sessionOperatorTelemetry` exposes rounds, locks, transcript length, spatial
checksum and rollup stats, but not the persisted transcript watermark
(`persistedTranscriptLength`), the store checkpoint (`lastCommitted`) or any
snapshot identity. The only cache-verification disclosure
(`snapshotCacheReverificationCount`) is gated behind `isCacheVerificationEnabled`
(`src/farmbench/runner/dispatcher.ts:655-661`).

### 1.4 The rollback primitives are not on the public API

`src/farmbench/public/ops-runner.ts:54-67` exports `ToolEnvelope`,
`ToolFailureData`, `ToolSession`, `createSession`, `invokeBatch`, `invokeTool`,
`availableTools`, `sessionState` and the envelope narrowing helpers. It does not
export `snapshotSessionMutable`, `restoreSessionMutable`, `SessionMutableSnapshot`,
`SessionPersistence`, `SessionOptions` or `BatchCall`, and `invokeBatch` does not
return a rollback token. An external agent harness therefore cannot even ask for
the documented transactional behaviour.

## How to fix

1. In `invokeBatch`, wrap the call loop in `try/catch`; on throw call
   `restoreSessionMutable(session, snapshot)` and rethrow (or return a failure
   envelope) carrying `rolledBack: true` and `failedIndex`. When a batch is
   deliberately non-transactional, publish `atomicity: 'independent'` on the
   envelope instead of leaving the semantics implicit.
2. Add the batch descriptor (`atomicity`, `rolledBack`, `failedIndex`,
   `callsCommitted`) to `ToolEnvelopeBase` and to the prompt protocol lines so the
   model can plan around it.
3. Export the snapshot/restore types and functions through
   `src/farmbench/public/ops-runner.ts` (and regenerate
   `src/farmbench/api-manifest.json`), or return an opaque rollback handle from
   `invokeBatch`.
4. Add `persistedTranscriptLength`, the checkpoint watermarks and
   `gridLiveChecksum` to operator telemetry under the existing verification flag.
5. Reconcile the three docs: `lat.md/runner-internals.md:41-45` (transactional),
   `lat.md/tools.md:21` (no rollback), `lat.md/machinery-labor.md:99` (exams are
   isolated so "batch rollback cannot erase those consequences").
