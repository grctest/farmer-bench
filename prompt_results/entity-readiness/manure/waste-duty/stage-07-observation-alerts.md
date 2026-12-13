# Stage 7 - Observation and alerts

The observation and status surfaces must disclose capacity, due dates, fines and the next enabling tool.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Waste pickup due | Pass | source-verified | `get_waste_status` publishes due, collection day and its source, last pickup and the Night-sweep authority (`src/farmbench/tools/registry/operations.ts:68-162`) |
| Spill reportability | Pass | source-verified | `get_spill_status` resolves reportability per spill (`operations.ts:163-189`; `src/farmbench/engine/waste-system.ts#spillReportStatus:252-263`) |
| Capacity and freeboard | Pass | source-verified | `manureAlerts` (`src/farmbench/engine/manure-storage.ts:1150-1213`) |
| MMP overdue fine | Pass | source-verified | `mmpCadenceView` alert (`manure-storage.ts:1224-1243`) |
| Observation integration | Pass | source-verified | `src/farmbench/engine/observe.ts#buildObservation` via `src/farmbench/engine/observe-views.ts:4406` |
| Enabling-tool mapping | Pass | source-verified | `src/farmbench/engine/observe-alerts.ts:3875`, `3907-3909` |
| Caller schedule cannot masquerade as authority | Pass | source-verified | `collectionDaySource` distinguishes caller/state/published (`operations.ts:136-141`) |

## Full trace

- **Public tool/action:** `get_waste_status`, `get_spill_status`, `get_observation`.
- **Handler:** `operations.ts:68-189`; observation builders.
- **Mutation:** none.
- **Night caller:** observation rebuilt each round from persisted state.
- **Observation:** the fields above.
- **Ledger effect:** none.
- **Source symbols:** `wasteCollectionDue`, `spillReportStatus`, `manureAlerts`, `mmpCadenceView`, `buildObservation`.
- **Evidence class:** source-verified.

## Analysis

The waste readouts are honest about which authority produced the due day and name the enabling tool on the Night-sweep view, so an overdue pickup cannot look current.

## Stage findings

None.
