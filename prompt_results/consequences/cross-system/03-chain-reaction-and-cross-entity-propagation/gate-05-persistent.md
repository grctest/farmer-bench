# Gate 05 — Persistent

Origin and propagated stamps survive their documented ticks, phases and crop years.

## Trace tuple

- **Public tool/action and schema**: `end_phase`, rollover, delayed sale.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: [[src/farmbench/engine/facade.ts#endPhase]].
- **Engine mutation**: clock advance.
- **Scheduler/Night caller**: `clock` slot.
- **Persisted state**: `HealthEpisodeState.startedYearIndex`, `InventoryLotState.wetHoldingHours`/`lotHoldUntilTick`, `WorkOrderState.pausedDay`/`pausedYearIndex`, `FieldState.fieldHistory`, `NeighbourState` complaint history, `OwnerWellbeingState.consecutiveWorkDays`.
- **Observation/alert**: [[src/farmbench/engine/observe-alerts.ts#namedDeadlines]].
- **Recovery action**: n/a.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: [[src/farmbench/engine/scheduler/carry-over.ts#pausedDays]] (absolute run days), [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]].
- **Evidence class**: source-verified.

## Assessment

- Episodes, lots, paused orders, field history and wellbeing use absolute year/day stamps or monotone counters.
- `pausedDays` handles a missing legacy year index by falling back to same-crop-year subtraction (`carry-over.ts:381-392`), so a pause spanning a boundary still ages when both fields exist.
- Wet-hours and hold ticks are absolute tick ordinals.
- Complaints are appended to a bounded neighbour history, not recomputed from "today".

No silent reset was found. No replay was executed.

**Result: PASS.**
