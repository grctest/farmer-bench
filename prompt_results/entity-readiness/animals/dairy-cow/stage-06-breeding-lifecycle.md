# Stage 6 - Breeding and lifecycle timing

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Breeding gate | `BREEDING_WINDOWS.cow = { minAgeDays: 450, minConditionScore: 2.5, gestationDays: 283 }` | source-verified |
| Lactation/dry | `CALIBRATED_DAIRY` 305-day lactation, 60-day dry period; `DAIRY_DRY_OFF_LACTATION_DAY = 245` (`src/farmbench/engine/calibrated-livestock.ts`) | source-verified |
| Wood curve | `#woodLactationYieldLbPerDay` (`calibrated-livestock.ts:234`) | source-verified |
| Dry-off in production | `livestock-tick-helpers.ts#productUnitsPerHead` returns 0 when `dairyDryOffDue(lactationDay)` | source-verified |
| Dry-off alert | `observe-alerts.ts` calls `shouldDryOff(herd.lactationDay)` with the **default** `dryPeriodDays = 0`, i.e. day 305 | source-verified |
| Growth | `SPECIES_GROWTH_CURVES.dairy_cow`: 40/180/600/680 kg, 730 d, FCR 6.5, lifespan 2,190 | source-verified |

## Findings

### DC-01 - Dry-off authorities disagree between production and alerts (Medium)

Production stops at day 245 (`dairyDryOffDue` = 305 - 60), but the observation alert fires at day 305 because it calls `shouldDryOff(lactationDay)` with the default zero dry period (`src/farmbench/engine/observe-alerts.ts`). The agent is told to dry off 60 days after the cow already stopped producing, and the prompt's two-authority caveat is confirmed. The two are the same helper family but different arguments, so the drift is an argument mismatch, not a duplicated table.

- Fix: pass `CALIBRATED_DAIRY.dryPeriodDays` in the alert call, or expose a single `dairyDryOffDue` read used by tick and alerts.
- Positive regression: at lactation day 245 the alert and the production stop agree.
- Negative regression: at day 244 neither fires.

### DC-F02 - Herd age reset at calving (Medium, shared)

`advanceHerdGestation` returns `daysSinceBirth: 0` on a calving, which is also the field used for the 2,190-day lifespan cull and growth.

- Fix: separate dam age from newborn age.
- Positive regression: an aged cow still reports its age after calving.
- Negative regression: the calf colostrum window still closes after 2 days.
