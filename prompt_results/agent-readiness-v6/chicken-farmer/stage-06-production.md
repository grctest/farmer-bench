# Stage 6: Production

Pullet-to-lay timing, photoperiod/molt multipliers, shell quality, egg accrual, mortality and housing pressure.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | Egg accrual is part of the herd tick; `layerProductionFactor` is consumed by `livestock-tick-helpers.ts#dailyProductUnitsFor`. |
| Reachable | Verified | Requires a registered layer herd with live head. |
| Executed | Verified | `layerProductionFactor` is called from `livestock-tick-helpers.ts:344-347` and applied at `:542-550`. |
| Effective | **Failed** | For a seeded laying batch the age factor is 0, so the multiplier is 0 for 126 days after `register` (CHK-A). |
| Observable | Partial | `poultryAlerts` reports light/shell/molt, but not the zero-lay seeded state; `status` overstates the multiplier (CHK-C). |
| Settled | Verified | Egg units accrue to `productUnits`/egg bucket and later convert to dozens on collection/sale. |
| Repeatable | Partial | Age curve tapers after 150 mature days (`layerAgeFactor`), floor 0.6. |

## Trace

- Public tool/action: implicit (Night herd tick); no direct production tool.
- Registration/availability: `poultryCycle` registered and layer species.
- Handler: `engine/livestock-tick.ts#advanceHerdForTick` via helpers.
- Engine mutation: `productUnits` accrual, `engine/livestock.ts#updateLivestock`.
- Scheduler/Night caller: Night herd tick; `advanceLayerProgramNight` moves rearing→laying at 126/63 days (`engine/poultry.ts:636-720`).
- Persisted state/invariants: `PoultryBatchState.phase/photoperiodHours/shellQualityPct`.
- Observation/alert: `poultryAlerts` (`engine/poultry.ts:723-819`).
- Ledger/NAV: egg inventory; no direct posting at accrual.
- Source symbol: `src/farmbench/engine/poultry.ts#layerProductionFactor`, `#layerLayMultiplier`.
- Evidence class: source-verified.

## Verdict

**Not functional** on the register path: a mature flock opted into the seam produces no eggs for 126 days because `layerAgeFactor` keys off the registration stamp rather than flock age.
