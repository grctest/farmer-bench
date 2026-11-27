# Stage 2 — Lactation (fully functional)

Daily yield, milking frequency, 305-day closure, dry-off and automatic dry-cow handling are live with a live tick caller.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `dailyMilkKg`/`shouldDryOff` `src/farmbench/engine/dairy-operations.ts:62,539`; manual dry-off through `manage_livestock` |
| Reachable | Pass | source-verified | `advanceHerdForTick` `src/farmbench/engine/livestock-tick.ts` |
| Executed | Pass | source-verified | `dailyMilkKg` evaluates `woodLactationYieldLbPerDay` with 1.15 factor for three milkings; `missedMilkingFactor` removes 15%/session |
| Effective | Pass | source-verified | `lactationCurveFraction = 1-exp(-5*d/305)`, zero at 0 and >305 (`dairy-operations.ts:51`); `shouldDryOff` closes lactation |
| Observable | Pass | source-verified | `rebreedingStatus` (:789), `dryOffEconomics` (:828) |
| Settled | Pass | source-verified | milk units accrue into inventory lots |
| Repeatable | Pass | source-verified | deterministic curve |

## Trace

`CALIBRATED_DAIRY` and `woodLactationYieldLbPerDay` (`src/farmbench/engine/calibrated-livestock.ts`) publish the calibrated Wood curve with 305-day lactation and 60-day dry period. `lactationCurveFraction` returns zero past day 305. `shouldDryOff(daysInMilk, dryPeriodDays)` and the tick's automatic dry-off close the lactation; manual dry-off is a paid husbandry action. A missed session cannot be recovered by a later double session (`missedMilkingFactor`).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Curve and dry-off math | source-verified | `dairy-operations.ts#lactationCurveFraction` :51, `#dailyMilkKg` :62, `#shouldDryOff` :539 |

No finding at this stage. No runtime probe.
