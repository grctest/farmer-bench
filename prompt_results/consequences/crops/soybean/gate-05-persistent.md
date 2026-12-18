# Gate 5 — Persistent

**Verdict: Partial.** Soil N credit, weed seedbank, pathogen pressure, lot moisture/grade, wet-holding clocks and debts all survive phase and year boundaries. The unharvested soybean stand survives as a stand but writes no rotation memory, so its consequence is not persisted as history (F1).

| Trace item | Soybean evidence |
|---|---|
| Public tool/action and schema | Any season followed by day-365 rollover and the next season's actions. |
| Registration and availability predicate | No tool needed for persistence; `advancePhase` rolls the clock (`clock.ts#advancePhase`, day 365 → year+1 day 1). |
| Handler | `crop-completion.ts#applyHarvestCompletion`, `soil.ts`, `market-system.ts`. |
| Engine mutation | The legume credit is written into `field.soil` N pools at harvest (`applyHarvestCompletion`, half nitrate/half ammonium); `advanceWeedSeedbank` keeps `weedSeedbank`; `refinedRotationQualityFactor` reads up to four seasons of history; storage records persist on lots. |
| Scheduler/Night caller | `runTick` at day 365 night; no annual-stand expiry exists except the perennial stand-life branch in `advanceFieldCrop`. |
| Persisted state | `field.soil.nitrogenKgHa`/`nitrateNitrogenKgHa`/`ammoniumNitrogenKgHa`, `weedSeedbank`, `fieldHistory`/`zoneHistories` (last four seasons), lot `storageQuality`/`grade`/`moisturePct`, `wetHoldingHours`, ledger balances, term loans. |
| Observation/alert | Next-season rotation readiness, soil report, storage status. |
| Recovery action | Rotate, cover crop, amend, dry, sell. |
| Buyer/disposal gate | Persisted lot quality is read by every outlet (`effectiveGradeForLot`). |
| Ledger/NAV settlement | Soil N is a NAV component (`scoring.ts#environmentalQualityBreakdown`); lots and liabilities persist into the next-year opening. |
| Exact source symbol | `clock.ts#advancePhase` (no stand clear); `crop-completion-harvest.ts:837-858` (SB-01 credit); `soil.ts#advanceWeedSeedbank`; `field-history.ts#withFieldHistory` (four-season bound); `market-system.ts` storage aging; `state/invariants.ts#assertStateInvariants`. |
| Evidence class | source-verified. |

**Year-boundary facts.** `advanceFieldCrop` clears only a perennial stand at the end of its stand life; an annual soybean `cropStand` is never cleared at rollover, so it persists into year 1 (and blocks a new planting until harvested, replanted or terminated). The N credit lives in the soil pool and is not reset. `fieldHistory` is bounded to four seasons, so rotation memory is retained for four years but not forever. No silent reset of lot moisture, grade, seedbank or receivables was found in the rollover path. What is missing is the inverse: an unharvested stand leaves *no record*, so its rotation consequence is not persisted (F1).
