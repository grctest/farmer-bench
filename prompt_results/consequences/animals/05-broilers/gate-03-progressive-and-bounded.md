# Gate 3 — Progressive and bounded

Verdict: **Pass** (clamped arithmetic), calibration caveat noted.

| Trace field | Value |
|---|---|
| Handler | `livestock-reserves.ts#dailyMortality` (:196), `#conditionDrift` (:138); `species-husbandry.ts#advanceSpeciesChoresNight` (:928). |
| Engine mutation | mortality rate accrues from feed/water/condition/health/thermal/crowding/disease (:214-239); litter decays per night (:953). |
| Bounds | `healthPct` clamped 0..100 (:1007); condition clamped 1..5 (`conditionDrift`:182); mortality returns integer head loss. |
| Ration phases | `BROILER_PHASES` starter ≤21, grower ≤42, finisher (livestock-ration.ts:113-117). |
| Heat / FCR | `heatIntakeFactor` (:925), `rationSwitchPenalty` (:460), calibrated FCR (`lat.md/livestock-systems.md:57`). |
| Evidence class | **source-verified** for clamps and phases; calibration **committed-artifact**. |

The FCR bands inside `meatChickenGrade` (2.2/2.6) are labelled "provisional" in source
(livestock-processing.ts:919-926) — see findings.
