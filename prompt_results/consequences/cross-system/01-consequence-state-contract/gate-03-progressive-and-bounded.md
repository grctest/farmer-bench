# Gate 3 — Progressive and bounded

**Verdict: Fully functional (source-verified).**

Severity and clocks worsen with exposure under published clamps, with no unbounded integer
or arbitrary reset.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `husbandry_task`, `manage_storage`, `manage_livestock` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeTool` |
| Engine mutation | `care.ts#careStatus` (penalty per day), `drying.ts#mycotoxinRiskIndex`, `drying.ts#wetBinSpoilageBu` |
| Scheduler / Night caller | `tick.ts#runTick` |
| Persisted state | `HerdState.healthPct`, `InventoryLotState.wetHoldingHours`, `FieldState.weedSeedbank` |
| Observation / alert | `livestock-reserves.ts#conditionTrendIsFalling`, `drying.ts#grainStorageRiskReadout` |
| Recovery action | feed/water/vet, aeration/drying |
| Buyer / disposal gate | `effectiveGradeForLot` (`sample` at risk ≥ 50) |
| Ledger / NAV settlement | `postLedgerEntry`, `computeNav` |
| Exact source symbol | `src/farmbench/engine/livestock-reserves.ts#dailyMortality` |
| Evidence class | source-verified |

## Notes
- `careStatus` clamps feed penalty to 2/day, water to 3/day, bedding to 0.25/day (`care.ts:410-421`).
- `dailyMortality` clamps the rate to 1 and head loss to `[0, head]` (`livestock-reserves.ts:261-269`).
- `mycotoxinRiskIndex` clamps to 0..100 (`drying.ts:945-954`).
- `missedMilkingFactor` floors at 0 (`dairy-operations.ts:167-172`).
No reset path was found that clears these without a paid action or a documented safe-moisture condition
(`clearWetClockIfDry`, `drying.ts:119`).
