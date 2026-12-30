# Gate 3 — Progressive and bounded

## Verdict

**Functional, with one masking defect (F-04).** Mite growth, starvation, queenless decline and winter loss compound under explicit clamps and integer settlement; no instant reset or unbounded integer. The baseline +1 health/tick recovery at or below the mite gate nets against dearth/water/siting debits.

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_bees` (`treat`, `feed`, `requeen`, `split`, `reposition`); Night `createApiarySystem`; `manage_sprayer` (spray order). |
| Registration / availability | `manage_bees` unconditional; spray orders via `create_work_order` / `activate_work_order`; `manage_sprayer action=notify` (coordination). |
| Handler | `manageBeesTreat`, `manageBeesFeed`, `manageBeesRequeue`; `createApiarySystem`. |
| Engine mutation | `updateColony` mite growth and health debit; `varroaGrowthFactor`/`varroaSeasonFactor`; `settleApiaryWinterAndStorage`; `winterLossFraction`; `deriveWinterRisk`. |
| Scheduler / Night caller | `createApiarySystem` runs each tick (sub-daily `/4` scaling); winter loss only at `day === 365 && phase === 'night'`. |
| Persisted state | `miteLevel` bounded `[0,1]` via `Math.min(1, …)`; `healthPct` bounded `[0,100]`; `population` floored at `0`; `winterFeedDeficitKg` unbounded float but clamped at the 365-night settlement (shortfallFraction ≤ 1); `starvationTicks` bounded by `WINTER_STARVATION_GRACE_TICKS` 28; `forageDearthTicks` reset to 0 when bloom returns; `smokeTaintPct` bounded `[0,100]`; `storageDays` bounded to 365. |
| Observation / alert | `apiaryAlerts` (`apiary:mite` at threshold/5, `apiary:health` < 50, `apiary:starvation` after 28 dearth ticks); `get_apiary_quality` (`winterRisk` band, `miteDynamics`). |
| Recovery action | `treat` (immediate 83%, cumulative 92% at 42 days, +14-day withdrawal), `feed`, `requeen` (25-day recovery, +2%/day population recovery), `reposition`. |
| Buyer / disposal gate | Persisted grade (`honeyGrade`/`storedGrade`) and `buyerStanding` carry the compounded damage; `apiarySaleBlocked` blocks while withdrawal active. |
| Ledger / NAV settlement | `valueCents` recomputed each tick = `round(25000 × population/20000 × health/100 × (1−sitingHazard)) + syrupReserveValueCents`, so compounding damage lowers NAV monotonically; winter write-off posts once. |
| Exact source symbols | `bees.ts#updateColony`, `#createApiarySystem`, `#MITE_HEALTH_DEBIT_PER_TICK`, `#MITE_SEASONAL_GAIN`; `bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD`; `apiary-quality.ts#varroaSeasonFactor`, `#varroaGrowthFactor`, `#varroaTreatmentGrowthFactor`; `calibrated-livestock.ts#winterLossFraction`, `#calibratedWinterRationKg`. |
| Evidence class | `source-verified`; constants `committed-artifact`. No runtime probe. |

## Clamp inventory

- `miteLevel` clamped to `[0,1]`; growth suppressed to 0 inside the 42-day treatment window (`VARROA_TREATMENT_GROWTH_SHARE = 0`), then resumes at the seasonal rate.
- `healthPct` clamped `[0,100]`; `MITE_HEALTH_DEBIT_PER_TICK` 0.5 when `miteLevel > 0.5`, else `+1` (see F-04 masking).
- `population` rounded, floored at 0; queenless mortality `1−(1−0.075)^(1/28)` per tick; starvation `×0.998`; dearth `×0.999`.
- Winter shortfall: `shortfallFraction = min(1, deficit / 27.2155)`; health `−= fraction×100`, population `×= (1−fraction)`.
- Winter loss per colony: `clamp(base 0.30 + 0.2·feedShare + 0.25·miteShare + 0.15·queenless, 0, 0.9)`.
- Smoke taint `[0,100]`; storage loss `[0,60]`.
