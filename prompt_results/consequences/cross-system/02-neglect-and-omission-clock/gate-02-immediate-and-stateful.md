# Gate 2 — Immediate and stateful

**Verdict: Fully functional (source-verified).**

The skip changes a persisted age, counter, severity, reserve, grade or liability field.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | omitted `husbandry_task` / `collect_products` / `schedule_maintenance` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | n/a (omission) |
| Engine mutation | `care.ts#careStatus` reads aging stamps; `livestock-tick-helpers.ts#settleMortality` writes mortality debt; `dairy-operations.ts#missedMilkingFactor` cuts yield |
| Scheduler / Night caller | `tick.ts#runTick` |
| Persisted state | `HerdCareState.lastFed*`, `HerdState.missedMilkings`, `MachineState` service hours |
| Observation / alert | `reserveAlerts`, `herdDecisionProjection` |
| Recovery action | the chore/service |
| Buyer / disposal gate | `livestockSaleGate`, `milkOutletBlock` |
| Ledger / NAV settlement | `postLedgerEntry`, `computeNav` |
| Exact source symbol | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Evidence class | source-verified |

## Notes
`settleMortality` accumulates a fractional debt and converts it to integer head loss under a
`(-0.999, 0.999)` clamp (`livestock-tick-helpers.ts:446-463`), so a skipped day is not lost to rounding.
`missedMilkingFactor` reduces yield 15% per missed session (`dairy-operations.ts:167-172`).
