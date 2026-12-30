# 3. Lock metadata — `lockedUntilPhase` tells the agent when to retry

**Question:** does a locked tool report `lockedUntilPhase` so the agent knows when to retry?

**Verdict:** yes, with a caveat — `lockedUntilPhase` is the literal string `"next phase"`; the actual phase name is supplied separately as `clearingPhase`.

## Documented contract

- `lat.md/tools.md#Observations` (line 33) — "Phase-lock rejections report `lockedUntilPhase` so an agent knows a 3-strike call lock clears at the next phase."
- `lat.md/tools.md#Agent tools` (line 23) — the guard order places the three-strike lock on identical failing calls and names `LIMIT_REACHED` with `lockedUntilPhase: 'next phase'`.
- `lat.md/runner-internals.md` (line 29) — "Three-strike failures publish `clearingPhase` and `expectedRecoveryTick`, and `sessionOperatorTelemetry` exposes active and impending `phaseLocks` on observations."
- `lat.md/error-model.md#Tool result codes` — lock rejections surface through the canonical `LIMIT_REACHED` code so the agent sees a retryable `rejected` status.

## Source trace (live callers)

- `phaseLockRecovery` (`src/farmbench/runner/dispatcher.ts:147-160`) advances a clock copy until the next interactive phase, returning `{clearingPhase, expectedRecoveryTick}`.
- Lock envelope construction: `dispatcher.ts:1190-1205` (unknown tool) and `dispatcher.ts:1368-1382` (known tool) both spread `...phaseLockRecovery(session)` and set `lockedUntilPhase: 'next phase'`.
- Telemetry view: `PhaseLockView` (`src/farmbench/tools/tool-codes.ts:101-107`) carries `{tool, failureCount, clearingPhase, expectedRecoveryTick}`; `sessionOperatorTelemetry` (`dispatcher.ts:624-666`) builds it; `withObservationRounds` (`tool-codes.ts:113-133`) publishes it on `get_observation`.
- Lock clearing: `session.failureCounts.clear()` / `session.lockedCalls.clear()` at `dispatcher.ts:840-841` (end_phase round-limit closure), `1544-1545` (phase phases), `1554` (end_phase transition), `1700-1701` (sleep), `1727-1728` (phase advance).

## Runtime evidence (`seed: "1"`)

From `probes/probe-locks.seed1.out`:

```json
{
  "code": "LIMIT_REACHED",
  "data": {
    "tool": "unlay_machine",
    "reason": "third identical failing call locked for this phase",
    "lockedUntilPhase": "next phase",
    "clearingPhase": "afternoon",
    "expectedRecoveryTick": 1
  }
}
```

- `sessionOperatorTelemetry(session).phaseLocks` gave `{tool: "unlay_machine", failureCount: 2, clearingPhase: "afternoon", expectedRecoveryTick: 1}`.
- `get_observation` while locked returned the same `phaseLocks` array.
- After `end_phase` (clock `phase: "afternoon"`, `ticks: 1`), `get_observation` returned `phaseLocks: []` and the retried call returned `UNKNOWN_MACHINE` (lock gone).
- Failure state did not mutate the farm: `stateHashBefore === stateHashAfterThreeFailures`.

## What works

- A locked call names both the tool and the real clearing phase/tick, and the lock is observable through telemetry and `get_observation`.
- The lock clears exactly on the next phase boundary and is never persisted as farm state.

## What is broken or missing

- **F5:** `lockedUntilPhase` is the fixed literal `"next phase"`, not the computed `clearingPhase`. An agent that follows only the documented field (rather than `clearingPhase`/`expectedRecoveryTick`) cannot tell morning→afternoon from evening→night. `phaseLockRecovery` already computes the answer.
- **F8:** no test asserts the `lockedUntilPhase`/`clearingPhase` payload for a known tool (the one existing lock test checks only the unknown-tool code).

## Fixes

- Set `lockedUntilPhase: recovery.clearingPhase` (or retain `"next phase"` for compatibility and add the phase name) in both lock sites (`dispatcher.ts:1199`, `1377`), and reuse one helper for the lock payload.
- Add a unit test covering a known tool's 3-strike lock payload and its clearing.

## Evidence classes

- `docs-verified`, `source-verified`, `runtime-probed` (`probes/probe-locks.seed1.out`).
