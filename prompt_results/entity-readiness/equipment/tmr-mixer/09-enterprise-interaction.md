# Stage 9 — Interaction with the dairy enterprise it serves

**Stage verdict: Fully functional**

The ration loop is a live chain from `mix_tmr` through persisted feed/ration state into milk yield, components, SCC, health and `dairyTankTick` — not a record-only "mixed TMR" label. Omitting a component cuts both yield and health, and milk from a treated cow is gated by withdrawal/`saleBlocked`.

## Complete trace

| Element | Current reality | Evidence class / source symbol |
|---|---|---|
| Mix → ration lot | `mix_tmr` validates four components, deducts the exact kg/value from inventory and creates a `tmr-ration` lot with `components`, `grainSharePct`, `componentKg`, `tmrMix` (mixing hours, fuel, wear, calibration debit, pad/feed flags). | source-verified — `tools/registry/inputs.ts` lines 690–732, 1071–1122. |
| Mix → herd stamp | `mix_tmr` stamps `fedTMRUntilDay`/`fedTMRUntilYear` on the target dairy herd (day + 7, year-rollover aware); feeding a `tmr-ration` lot through `feed_livestock` does the same and stores `feedLot.components` + `rationOutputDebitPct`. | source-verified — `inputs.ts` lines 1133–1147; `tools/livestock/registry-livestock.ts` lines 933–996. |
| Ration → milk yield | Night production multiplies the daily-milk path by **1.1** while `fedTMRUntil` is active; `dailyMilkKg` is the Wood-curve authority, ×2.20462 lb/kg, missed-milking, tank-dump, mastitis, wildlife, parlor-condition factors. | source-verified — `engine/livestock-tick-helpers.ts` lines 536–564; `engine/dairy-operations.ts#dailyMilkKg` line 153; `#missedMilkingFactor`. |
| Completeness → yield & health | `evaluateRation` cuts output and raises `healthPenalty` (`DAIRY_TMR_HEALTH_PENALTY_MAX`) for a missing TMR line; the calibration debit compounds via `rationOutputDebitPct`. Notices name the missing line. | source-verified — `engine/livestock-husbandry.ts` lines 278–309. |
| SCC / components / grade | `deriveMilkComponents` + `milkComponentPricing`, `milkSccDiscountFactor`, `milkGrade`, `milkSettlementMultiplier`. | source-verified — `engine/dairy-operations.ts#deriveMilkComponents`, `#milkSccDiscountFactor`, `#milkGrade`, `#milkSettlementMultiplier`. |
| Tank → saleable milk | `dairyTankTick` tracks stored temperature/passive leak and `dumpShare`; `tankDumpNotice` flags `WARM_TANK`/`COOLER_FAILURE`; `bulkTankOccupancyLitres` derives occupancy from unsold milk so a sale frees space. | source-verified — `dairy-operations.ts#dairyTankTick`, `#tankDumpNotice`, `#bulkTankOccupancyLitres`. |
| Withdrawal / saleBlocked | `milkOutletBlock` is the single gate for processor and alternate outlets; it delegates to `sharedOutletLotBlock` for withdrawal/quarantine/`saleBlocked` and returns `LOT_BLOCKED` with an enabling tool and zero payable; caller override keys are echoed in `ignoredArgs`. | source-verified — `dairy-operations.ts#milkOutletBlock` lines 901–964. |
| Observability | `buildObservation.tmrMixing` publishes ration-lot counts, components, shares, calibration debit, frozen/soaked/untrafficable counts and `enablingTool: 'mix_tmr'`; herd detail publishes production/withdrawal. | source-verified — `engine/observe.ts#buildObservation` lines 4027–4053; `observe-views.ts#herdWithdrawalClocks`. |

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| Mix creates persisted feed/ration state and a 7-day dairy top-dress | source-verified | Pass |
| Complete ration lifts milk via 1.1 multiplier; missing line cuts yield and health | source-verified | Pass |
| SCC/components/grade and tank handling consume persisted truth | source-verified | Pass |
| Milk from treated cow gated by withdrawal/saleBlocked | source-verified | Pass |
| Record-only "mixed TMR" with unchanged milk/health | source-verified | **Not present** (real loop) |

## Stage findings

- None. This is the load-bearing seam and it is source-wired end to end. Caveat: the 1.1 top-dress is a state-stamped multiplier, not a full nutrition model; the completeness/ration-quality cuts are the substantive quality levers.

Back to [README index](README.md).
