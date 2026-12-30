# Stage 4 — Batches

## Scope

`invokeBatch` ordering, per-call atomicity versus batch-level rollback, misplaced phase-advance handling, round charging, and telemetry recording.

## Documented contract

- `lat.md/tools.md` (Dispatcher sessions): "`invokeBatch` runs every call in a round independently in order, giving each call atomicity without a batch-level rollback... There is no batch-level rollback path: `restoreSessionMutable` exists but is unused by the dispatcher." It also requires `end_phase`/`end_day` to be last and isolates certification exams. The 12-call round cap is a dashboard/session-layer limit, not an `invokeBatch` limit.
- `lat.md/runner-internals.md` (Session snapshots and perturbation): restart-safe snapshot/restore exists but is not wired into the dispatcher.
- `lat.md/error-model.md` (Tool result codes): `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL` are dispatcher/guard rejections rather than thrown errors.
- Prompt section 3.4 states the expectation "`invokeBatch` is transactional with rollback on failure".

## Source inspected

- `src/farmbench/runner/dispatcher.ts#invokeBatch` (misplaced phase guard, certification isolation, `snapshotSessionMutable`, per-call loop, one-round charge, dedupe mapping).
- `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`, `#restoreSessionMutable` (exported but no dispatcher caller).
- `src/farmbench/runner/dispatcher.ts#ToolFailureData` (`rolledBack`/`failedIndex` fields).

## Runtime observations (seed `1`)

Probe: `probes/probe-dispatcher-stress.seed1.ts` (section `batches`).

### Mixed batch with an intentional failure

Batch: `[start_work_order({fieldId:"F-001", operation:"till"}), does_not_exist, get_observation]`

| Index | Tool | Code | Status | dedupe |
|---|---|---|---|---|
| 0 | `start_work_order` | `OK` | `ok` | `fresh` |
| 1 | `does_not_exist` | `NOT_FOUND` | `rejected` | `fresh` |
| 2 | `get_observation` | `OK` | `ok` | `fresh` |

- State changed from `05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29` to `b9e4141bc730a634b9ca5458edae47b7a75b96283b3c2cd960aa1155e346379c`.
- Work orders went from 0 to 1 and stayed at 1. No envelope carried `rolledBack`; the failed index did not undo the successful first call.
- **Finding:** the batch is *per-call* atomic, not transactional. This matches `lat.md/tools.md` and the code, but contradicts the prompt's section 3.4 expectation and the leftover `rolledBack`/`failedIndex` fields consumed by the web/operator protocol.

### Misplaced phase advancement

Batch `[end_phase, get_observation]` returned two `PHASE_ADVANCEMENT_NOT_FINAL` rejections, one per native call, with `data.index`, `data.misplacedIndex: 0` and `data.misplacedName: "end_phase"`; the phase did not advance and no round was charged (`chargeRound: false`).

### Failure in a two-call batch

Batch `[start_work_order, does_not_exist]`: first `OK`, second `NOT_FOUND`. Rounds used went 1 → 2 (one round per uncached batch), and `workOrders` went 1 → 2, confirming there is no rollback of the successful mutation when a later call fails.

### Telemetry records attempts

After the probes, `sessionOperatorTelemetry` reported:

- `toolCallCounts: {start_work_order: 2, does_not_exist: 2, get_observation: 1}`
- `errorCodeCounts: {NOT_FOUND: 2}`
- `transcriptLength: 5`
- `phaseLocks: [{tool:"does_not_exist", failureCount:2, clearingPhase:"afternoon", expectedRecoveryTick:1}]`
- `unfinishedWorkOrderIds: ["WO-001", "WO-002"]`

Telemetry records every attempted call, including failures, as expected.

### Batch size

`invokeBatch` has no call-count cap. `BATCH_TOO_LARGE` is a handler-level code (e.g. variable-rate `zoneRates`, grid batch, foundation pages), not an `invokeBatch` limit. The 12-call cap is enforced at the dashboard/session layer, matching the documentation.

## Verdict for stage 4

**Pass on implemented contract; finding on prompt intent.** Ordering, per-call atomicity, one-round charging, misplaced-advance rejection, and telemetry work. The prompt's "transactional with rollback on failure" expectation is not met; the code and `lat.md` agree on per-call atomicity, leaving the prompt and the UI's unused `rolledBack` fields out of step.
