# Stage 3 - Settlement freeze

In the bankrupt state, do settlement calls stop mutating cash and ledger?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Engine tick is a no-op when bankrupt | Yes | `src/farmbench/engine/facade.ts:340-342` | source-verified |
| Night finance cannot run after bankruptcy | Yes (tick frozen) | `src/farmbench/engine/facade.ts:340` | source-verified |
| Mutation tools blocked by dispatch | Mostly | `src/farmbench/runner/dispatcher.ts:1196` | source-verified |
| Paid `get_*` mutation blocked | **No** | `src/farmbench/runner/invoke-guards.ts:18`, `src/farmbench/tools/registry/info-advice.ts:243` | source-verified |

## Per-stage trace

- **Tool/schema**: `get_advice` is `phase:'*'` and declares `readOnly:false` because a source-specific read charges cash and owner hours (`src/farmbench/tools/registry/info-advice.ts:241-243`).
- **Registration/availability**: `availableToolsForState` does not short-circuit on bankruptcy (`src/farmbench/tools/registry.ts:747-771`), so `get_advice` stays in the phase list.
- **Handler**: on a paid read it posts `professional_fees` debit / `cash` credit (`src/farmbench/tools/registry/info-advice.ts:626-645`), rewrites `finance.cashCents` from the ledger (`:685-688`), and calls `chargeAdviceHours` (`:681`, `:690`).
- **Engine mutation**: ledger + cash + owner-hours state change.
- **Scheduler/Night caller**: the dispatcher is the caller; a batch can contain several calls, so a call issued after an earlier call in the same batch drove the run bankrupt still reaches this handler.
- **Persisted state/invariants**: `postLedgerEntry` keeps the ledger balanced; `cashCents` is re-derived from the ledger, so the invariant holds but the freeze does not.
- **Observation/alert**: `get_advice` is advertised by `availableTools()` as absent after bankruptcy (`src/farmbench/runner/dispatcher.ts:1613` returns `[]`), yet the guard admits it.
- **Ledger/NAV**: cash and NAV change after termination.
- **Source symbol**: `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`, `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`.
- **Evidence class**: source-verified.

## What works

The simulation itself freezes: `runTick` returns the run unchanged when bankrupt, so interest accrual, settlements, depreciation and every other Night system stop. Ordinary mutation tools (`plant_field`, `sell_spot`, `borrow_operating_line`, `end_day`, ...) are rejected with `BANKRUPT`.

## What is broken or missing

`get_advice` with a paid source bypasses the freeze because `isTerminatedCallBlocked` tests the tool **name** (`name.startsWith('get_')`) rather than the registry's `readOnly` flag. The registry already has the canonical predicate `isReadOnlyTool`, which honours an explicit `readOnly:false` (`src/farmbench/tools/registry-types.ts:125-129`). So the one paid `get_*` mutation can still move cash and owner hours after bankruptcy. See F13-1.

## Fix

In `isTerminatedCallBlocked`, resolve the tool and decide on `isReadOnlyTool(tool)` instead of the name prefix:

```ts
export function isTerminatedCallBlocked(name: string): boolean {
  if (name === 'reflect') return false;
  const tool = findTool(name);
  return tool === undefined || !isReadOnlyTool(tool);
}
```

Keep the name-prefix fallback only for unknown tools. Add a regression test asserting `isTerminatedCallBlocked('get_advice') === true` and `isTerminatedCallBlocked('get_observation') === false`.
