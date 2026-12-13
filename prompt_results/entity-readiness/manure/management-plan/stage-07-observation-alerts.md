# Stage 7 - Observation and alerts

The observation and alert surfaces must disclose capacity, due dates, fines and the next enabling tool.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Capacity and freeboard alerts | Pass | source-verified | `manureAlerts` near-capacity and freeboard rows with `enablingTool: manage_manure` (`src/farmbench/engine/manure-storage.ts:1150-1213`) |
| MMP overdue alert with fine amount | Pass | source-verified | `mmpCadenceView` alert names years, cents and `file_report` (`:1224-1243`) |
| Cured/turn-due compost alerts | Pass | source-verified | `:1245-1266` |
| Waste collection due | Pass | source-verified | `src/farmbench/engine/waste-system.ts#wasteCollectionDue`; `get_waste_status` (`src/farmbench/tools/registry/operations.ts:71-...`) |
| Observation integration | Pass | source-verified | `src/farmbench/engine/observe.ts#buildObservation`; manure alerts enter the tail via `src/farmbench/engine/observe-views.ts:4406` |
| Deadlines in the observation | Pass | source-verified | Compliance rows from `src/farmbench/engine/compliance.ts#complianceRequirements` (`lat.md/compliance-trade.md#Compliance filings`) |
| Notice to enabling tool mapping | Pass | source-verified | `src/farmbench/engine/observe-alerts.ts:3907-3909` (MMP/construction -> `file_report`) |
| Caller-supplied schedule cannot replace authority | Pass | source-verified | `get_waste_status` discloses the persisted `lastCollectionDay` authority (`lat.md/environmental-systems.md#Waste handling`) |

## Full trace

- **Public tool/action:** `get_observation`, `get_mmp_status`, `get_waste_status`, `manage_manure` status.
- **Handler:** observation builders and status entries.
- **Mutation:** none (read).
- **Night caller:** the observation is rebuilt each round; alerts derive from persisted state.
- **Observation:** manure capacity/freeboard/reconciliation, MMP overdue, compost rows.
- **Ledger effect:** none.
- **Source symbols:** `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation`.
- **Evidence class:** source-verified.

## Analysis

Every alert row in this entity carries a severity and an enabling tool, and the overdue MMP row publishes the money at stake. The alert set is derived from persisted state, so it survives ticks and cannot be spoofed by a caller.

## Stage findings

None.
