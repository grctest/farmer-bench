# Stage: path parity

Design intent: `lat.md/runner-internals.md#Guards, limits, and validation` says both execution paths share one ordered guard contract. The prompt asks that the direct engine path and the dispatcher report the same winning code.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | tool envelopes on the dispatcher path; a `FarmRun` return on the facade path. |
| Reachable | Yes | `invokeToolCore` from `dispatcher.ts:972` and `scripted.ts:1411`; `endPhase` from `facade.ts:301`. |
| Executed | Yes | both paths run in normal operation. |
| Effective | Partial | the two *tool* entry points share guards; the facade path has no guard codes (F47-2). |
| Observable/recoverable | Yes | the facade silently returns the run unchanged on bankruptcy (`facade.ts:337-339`). |
| Settled/durable | Yes | the facade's tick validates invariants on Night close (`:332-336`). |
| Repeatable/economical | Yes | deterministic. |

## Per-stage trace

- **Shared core:** `invokeToolCore` is called by the dispatcher (`src/farmbench/runner/dispatcher.ts:972`) and the scripted agent (`src/farmbench/runner/scripted.ts:1411`) - these two paths are code-identical.
- **Facade path:** `endPhase` asserts catalog references, resolves systems, validates on Night, returns the run unchanged when `isBankrupt` (`src/farmbench/engine/facade.ts:301-345`), otherwise calls `runTick` (`src/farmbench/engine/tick.ts:87`).
- **No codes:** the facade returns a `FarmRun`, not a `ToolEnvelope`; there is no round budget, unknown-tool or phase-lock concept at that layer.
- **Bankruptcy:** `isBankrupt` = `bankruptcyReason(state) !== null` (`src/farmbench/engine/scoring.ts:1817-1834`, `:1072-1074`); the facade no-ops silently, the dispatcher rejects with `BANKRUPT` (for non-read tools).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `src/farmbench/engine/facade.ts#endPhase`.
- **Evidence class:** source-verified.

## Notes

Parity holds between the dispatcher and scripted tool paths, not between the dispatcher and the engine facade. A test that expects one identical code from both would be testing an architecture that does not exist; the correct comparison is dispatcher versus scripted, or a documented facade-level equivalent (silent no-op).
