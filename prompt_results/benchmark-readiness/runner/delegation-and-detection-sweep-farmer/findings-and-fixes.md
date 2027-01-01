# Findings and fixes

## High

### F1. The entire runner delegation surface has no production caller

- **Evidence:** `rg -n "scoreDelegationInstruction|delegationRecordFromResult|persistDelegationRecord|delegationStatus|createDelegationManager|workerObservation" src/farmbench/tools src/farmbench/engine src/farmbench/runner` (excluding `runner/delegation.ts`) returned nothing. The helpers appear only in `tests/` and `public/ops-runner.ts` / `api-manifest.json`.
- **Impact:** the documented delegated-work evidence path is not wired into the live dispatcher or agent tool surface. Only the separate `engine/delegation.ts` work-order seam runs in production.
- **Fix:** wire `createDelegationManager` (or an equivalent dispatcher hook) into the operator/agent surface that accepts delegated tasks, or explicitly mark the runner module as an API-only harness in the docs.

## Medium

### F2. Documented cap and budget constants are module-private

- **Evidence:** `src/farmbench/runner/delegation.ts:16` `const MAX_DELEGATION_RECORDS = 400` and line 81 `const DEFAULT_MAX_CALLS_PER_TASK = 6` are not exported; docs link `#MAX_DELEGATION_RECORDS` and `#DEFAULT_MAX_CALLS_PER_TASK`.
- **Impact:** operators/tests cannot import the constants to pin the documented caps; symbol links do not resolve.
- **Fix:** export both constants (they are immutable contract values) and add them to the public ops barrel/API manifest if that is the intended contract.

## Low

### F3. `runDetectionSweep` has no production caller

- **Evidence:** `rg -n runDetectionSweep src` shows only `public/ops-runner.ts` and tests.
- **Impact:** the measurement harness is not part of any scheduled validation or report in this repo slice.
- **Fix:** call it from a calibration/validity script if sweep calibration is expected to be live, or document it as a manual harness.

### F4. Per-task call budget is not cumulative per worker

- **Evidence:** `delegateTask` enforces `task.calls.length > limit`; a manager can issue unlimited separate tasks to the same worker.
- **Impact:** the phrase "worker exceeding its call budget" is satisfied per task only.
- **Fix:** if a cumulative budget is intended, track calls per `worker.id` on the manager and reject when the total exceeds `maxCallsPerTask`.

## Implementation status

Verified against the current tree on 2026-12-31.

### F1 — Entire runner delegation surface had no production caller (High)

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/cli/commands/delegation.ts#runDelegationProbeCommand`, `src/farmbench/cli.ts#runCli` (new `delegation` route and help entry).
- **Change:** Added the operator `farmbench delegation [--seed <value>]` command. It creates a fixed-seed run and dispatcher session, builds a worker spec with a restricted tool allow-list and information scope, and runs `createDelegationManager(...).delegate(...)`, which exercises `scoreDelegationInstruction`, `workerObservation`, `delegationRecordFromResult`, `persistDelegationRecord` and `delegationStatus` in one production path: a vague instruction, a specific action, a forbidden-tool refusal, and an over-budget rejection.
- **Evidence:** `bun src/farmbench/cli.ts delegation --seed test-seed` exited 0 and reported `instructionQuality {vague:'vague', specific:'specific'}`, two persisted records (the forbidden task is not persisted), `forbiddenCode: 'DELEGATION_TOOL_FORBIDDEN'` and `overBudgetRejected: true`. Regression test `tests/unit/cli.test.ts` — "runs the delegation probe and detection sweep commands" passes.

### F2 — Documented cap and budget constants were module-private (Medium)

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/runner/delegation.ts#MAX_DELEGATION_RECORDS`, `src/farmbench/runner/delegation.ts#DEFAULT_MAX_CALLS_PER_TASK`, `src/farmbench/public/ops-runner.ts`, `src/farmbench/api-manifest.json`.
- **Change:** Exported both constants and re-exported them from the runner ops facet; regenerated the API manifest.
- **Evidence:** `bun run api:manifest` wrote the manifest with 1124 exports and `bun run api:check` reported it matches. The `lat.md` symbol links now resolve.

### F3 — `runDetectionSweep` had no production caller (Low)

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/cli/commands/detection-sweep.ts#runDetectionSweepCommand`, `src/farmbench/cli.ts#runCli` (new `detection-sweep` route and help entry).
- **Change:** Added `farmbench detection-sweep [--seed] [--days] [--planted] [--violation-kind]`, which validates flags and prints the `runDetectionSweep` result as JSON.
- **Evidence:** `bun src/farmbench/cli.ts detection-sweep --seed test-seed --days 5 --planted 10` exited 0 with five sweep points; `--days 0` exits 2. Covered by the CLI regression test above.

### F4 — Per-task call budget was not cumulative per worker (Low)

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/runner/delegation.ts#createDelegationManager` (cumulative `callsUsedByWorker` tracking).
- **Change:** The manager now counts calls submitted per `worker.id` and rejects (before dispatch, with `RangeError`) when `used + task.calls.length > limit`; `delegateTask` still enforces the per-task limit.
- **Evidence:** `tests/unit/runner/agent-surface.test.ts` — "manager enforces a cumulative per-worker call budget" passes; the CLI probe reports `overBudgetRejected: true` after three prior calls.
- **Intentional behavior change:** manager-level call budget is now cumulative per worker. No comparability impact: delegation records are evidence-only and no run, golden or reference artifact was touched.
