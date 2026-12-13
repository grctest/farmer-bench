# Recovery and transactions

What happens after a deliberate rejection: whether the session stays usable and whether a half-applied mutation can survive. Overall result: **functional**; two attribution/coverage notes (`F-07`, `F-08`).

Docs: [[error-model#Error model]], [[simulation#Simulation core#Phase clock]], [[simulation#Simulation core#Tick ordering]], [[runner-internals#Runner internals]], [[state-seams#State seams#Catalog references]].

## Per-call commit and rejection

Source: `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1008-1629).

Order of guards: round budget (1015-1030), JSON-serializable args (1032-1047), payload size (1048-1061), unknown-tool lockout (1070-1098), phase availability (1100-1114), external-labour policy (1116-1129), `dry_run` support (1130-1147), `undefined` args (1148-1162), non-interactive Night rejection (1164-1184), domain prerequisite (1186-1205), bankruptcy block (1207-1217), session tool list (1219-1248), identical-failure lockout (1250-1266), arg shape and schema (1268-1303), then the handler (1457-1494).

After the handler returns:

1. Unknown result codes become `HARNESS_ERROR` and a harness fault is recorded (1495-1508).
2. The candidate state passes `assertStateInvariants` unless the tool is read-only and returned the identical state (1538-1555). On failure the candidate is **discarded** (never assigned to `session.run`), the envelope is `VALIDATION_ERROR` with `reason: 'INVARIANT_VIOLATION'` and the error message, and the round is charged (1541-1553).
3. Only then is `session.run` updated (1556, 1608), so no half-applied state survives a rejected call. Handler exceptions are classified by `classifyToolError` (1475-1494; see `src/farmbench/tools/tool-codes.ts:944-958`).

Recovery properties: the session remains usable because `session.run`, the clock and the grid world are unchanged; the rejected envelope is retriable. In single-call mode `invokeToolInternal` caches the envelope by idempotency key (964-995), so an identical repeat returns the cached rejection without charging another round. One observation: the invariant-rejection path returns before the failure-count block (1612-1620), so it never counts toward the three-strike `LIMIT_REACHED` lock; only the round charge bounds repeated attempts.

### `F-07` (low): a handler's invariant violation is attributed to the agent

A corrupt state produced by a handler is a programming fault, but the envelope is `VALIDATION_ERROR` (agent-shaped) with no harness marker and no `pushHarnessError` call. `lat.md/error-model.md:15` reserves `VALIDATION_ERROR` for agent input and says `HARNESS_ERROR` fails the attempt. Fix: either classify it as a harness fault (record `harnessFaultFrom`, return `HARNESS_ERROR`) and accept the attempt-level consequence, or add an explicit attribution field while keeping the session recoverable. Regression: positive - a handler returning corrupt state records exactly one harness fault and commits nothing; negative - a malformed argument still yields `VALIDATION_ERROR` and no harness fault.

## Batch transaction

Source: `invokeBatch` (`dispatcher.ts:1675-1816`) and `src/farmbench/runner/session-snapshot.ts`.

- `BATCH_TOO_LARGE` (1679-1688) and `PHASE_ADVANCEMENT_NOT_FINAL` (1689-1703) are non-throwing rejections (`chargeRound: false`). A certification exam must be invoked alone (1704-1717).
- Before the first call, `snapshotSessionMutable` captures the run, round counters, reflection state, failure/lock sets, idempotency map, transcript lengths, the cloned grid store (typed arrays and `DirtyChunks` prototype preserved, `session-snapshot.ts:38-63`), the tool-name cache and the durable run-store checkpoint (67-99).
- On any failed call (except an isolated `CERT_EXAM_FAILED`, which must commit its fee and cooldown), `restoreSessionMutable` restores every seam, truncates the run store back to the checkpoint (151-159), clears the rollup cache (147) and the snapshot cache (150), and the loop breaks. The batch's store writes and transcript tail are therefore rolled back together; the comment at 1756-1758 states the intent and the implementation matches it.
- Failure counters and locked calls are merged monotonically rather than erased (125-134), so a failed batch cannot launder the three-strike counter.
- Envelopes for calls at or after the failed index are rewritten with the restored `stateHash`/`navCents`; earlier successful calls are marked `ok: false`, `reason: 'ROLLED_BACK'`, `rolledBack: true`, `failedIndex` (1776-1815). Note that, because the loop breaks, the returned array can be shorter than the request; callers must not assume one envelope per call.

No gap found in the rollback itself.

## Phase advance and persistence recovery

`advanceSessionPhase` (`src/farmbench/runner/phase-advance.ts:109-176`) calls `endPhase`, which validates only on the Night cadence, runs the canonical systems through `runTick`, and re-validates. If any invariant throws, the exception propagates before `commitSessionPhase` (162-174), so no phase row or snapshot is written for the failed tick. On success `commitSessionPhase` (`src/farmbench/runner/session-commit.ts:84-117`) commits the snapshot, day log and transcript slice through `RunStore.commitPhase`; `session.lastCommitted` advances only after the store returns, and the batch checkpoint/`truncateRunAfter` path is the recovery mechanism if a later step in the same batch fails. `MAX_END_DAY_TRANSITIONS` bounds a stuck end-day cascade (`phase-controller.ts`, documented in [[simulation#Simulation core#Sleep and multi-day advance]]).

`runTick` (`src/farmbench/engine/tick.ts:87-120`) is pure: systems receive and return state, and the advanced state is returned only after `assertStateInvariants` passes. A throwing system leaves the caller's `run.state` untouched.

## `F-08` (low): catalog-reference guard is missing at per-call dispatch

`lat.md/state-seams.md:37-43` says `assertNoCatalogReferences` runs "on every facade state transition and at dispatch". Source: it runs at `facade.ts:307,319,349` (endPhase), `219,269,279` (create/restore) and `dispatcher.ts:396` (session boot only). A handler that returned state aliasing catalog objects would pass the per-call invariant check and commit to `session.run` (and could be persisted by a handler before the next facade transition), only to be rejected later. Fix: call `assertNoCatalogReferences(nextState, session.run.catalog)` next to the invariant check at `dispatcher.ts:1538-1554` (or `detachCatalogReferences` at commit, as the facade does). Regression: positive - a stub handler returning a catalog leaf throws and commits nothing; negative - a cloned plain value passes.

## `F-06` cross-reference

The bare `Error` thrown by `assertDomainCapabilities` (`src/farmbench/engine/active-domains.ts:113`) is classified as `HARNESS_ERROR`/`harness: true` by `classifyToolError`, and the guard is unreachable for well-typed state; see [hub-and-foundation.md](hub-and-foundation.md#active-domains).
