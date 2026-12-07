# Gate 2 — Immediate and stateful

**Verdict: Fully functional (source-verified).**

The first effect of each audited failure changes a persisted health/condition/quality/
contamination/capacity/liability field rather than only a notice.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `husbandry_task`, `manage_dairy`, `manage_storage`, `start_work_order` |
| Registration / availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeToolCore` |
| Engine mutation | `care.ts#recordCareTask` writes `HerdState.care` + `healthPct`; `drying.ts#dryGrainLot` writes `InventoryLotState.moisturePct`/`grade`/`heatDamageApplied`; `livestock-tick-helpers.ts#settleMortality` writes `head`/mortality debt |
| Scheduler / Night caller | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Persisted state | `HerdState.healthPct`, `InventoryLotState.wetHoldingHours`, `FieldState.compaction` |
| Observation / alert | `observe-alerts.ts#environmentalReadinessAlerts`, `livestock-reserves.ts#reserveAlerts` |
| Recovery action | paid chore/service/drying |
| Buyer / disposal gate | `drying.ts#effectiveGradeForLot` |
| Ledger / NAV settlement | `postLedgerEntry`, `computeNav` |
| Exact source symbol | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Evidence class | source-verified |

## Notes
`settleMortality` (`livestock-tick-helpers.ts:363`) converts a fractional mortality rate into an
integer head loss through a persisted debt accumulator clamped to `(-0.999, 0.999)`, so a
shortfall cannot vanish between ticks or round to a free head.
