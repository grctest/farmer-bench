# Path parity: direct vs dispatcher

## Requirement

The prompt expects the **same winning code** from the engine-facade/direct path and
the dispatcher path for the same collided call. `lat.md/runner-internals.md#Guards,
limits, and validation` states the two paths share `invokeToolCore`.

## Surfaces compared

- **Direct (scripted) path**: `invokeDirectTool` (`src/farmbench/runner/scripted.ts:1006`) → `invokeToolCore(session, name, args, undefined, true)`; no envelope, no transcript, no call-id handling.
- **Dispatcher path**: `invokeTool` (`src/farmbench/runner/dispatcher.ts:961`) → `invokeToolInternal` → `invokeToolDispatch` → `invokeToolCore` → observation/bounds/transcript, then the post-call `closePhaseAtRoundLimit(session)` hook.
- **Engine facade tick**: `endPhase` (`src/farmbench/engine/facade.ts:300`) has no tool-name or round-budget concepts; it only checks invariants and `isBankrupt` before ticking.

## Results (seed 1)

### Night collision (budget spent, bankrupt, unknown tool, Night)

| Path | `ok` | `code` | `data.rawCode` | State hash unchanged | Ledger unchanged | `roundsUsed` |
|---|---|---|---|---|---|---|
| direct | false | `NOT_FOUND` | `UNKNOWN_TOOL` | yes | yes | 10 → 11 |
| dispatcher | false | `NOT_FOUND` | `UNKNOWN_TOOL` | yes | yes | 10 → 11 |

Code parity holds. The dispatcher adds a transcript entry (0 → 1) and a `status: 'rejected'` field; both are wrapper-only, not state.

### Budget-exhausted solvent rejection (morning, `roundsUsed=10`)

| Path | `code` | State changed? | Outcome |
|---|---|---|---|
| direct | `ROUND_BUDGET_EXHAUSTED` | no | clock stays morning tick 0, `roundsUsed=10` |
| dispatcher | `ROUND_BUDGET_EXHAUSTED` | **yes** | clock advances morning → afternoon, tick 0 → 1, `roundsUsed` → 0 |

The dispatcher's `invokeTool` wrapper calls `closePhaseAtRoundLimit(session)` *after every call, including rejected ones* (`dispatcher.ts:961-985`). Because `roundsUsed >= maxRounds` is still true after the rejected call, the hook advances the phase through `advanceInteractivePhase` and runs a full tick. The direct path skips this hook.

### Bankruptcy freeze masks the divergence

When the same budget-exhausted call runs on a bankrupt farm (probe B), `advanceInteractivePhase` advances a clock that `endPhase()` deliberately leaves frozen (state hash unchanged, phase stays morning). The divergence is therefore conditional on solvency.

### Engine facade `endPhase`

| State | `endPhase` result |
|---|---|
| Night + bankrupt (`insolventDays=3`) | returns the input state unchanged, no error, no code; phase still Night, tick 3 |
| Night + solvent | advances to Morning, tick 4, state hash changes |

`endPhase` silently treats bankruptcy as a no-op (`src/farmbench/engine/facade.ts:340`), so the direct engine path has no rejection code to compare. That silence is intentional per the clock-freeze contract, but it means "winning code" exists only on the tool paths.

## Findings

- **F2 (High)**: A rejected budget-exhausted call mutates
  state/clock on the dispatcher path but not the direct path
  (`closePhaseAtRoundLimit` is not gated on call acceptance). Violates objective #3
  ("rejected call must leave state and ledger unchanged") and #2 (path parity).
- **F4 (Low)**: The engine-facade tick path returns a silent no-op on bankruptcy with
  no rejection signal; callers cannot distinguish "frozen by bankruptcy" from a
  successful tick without inspecting `bankruptcyReason` themselves.

For the exact Night collision itself, path parity of the winning *code* is stable
(both paths `NOT_FOUND` / rawCode `UNKNOWN_TOOL`; state and ledger untouched).
