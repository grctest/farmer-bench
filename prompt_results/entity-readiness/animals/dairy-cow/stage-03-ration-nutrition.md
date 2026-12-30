# Stage 3 — Ration and nutrition: good and bad

## Scope

The TMR requires hay, silage, cattle-grain and mineral-mix; missing any component
must cut both milk yield and health. Heat must depress intake; 22 kg/day feed and
80 L/day water are published; calf colostrum must pass through
`COLOSTRUM_WINDOW_DAYS`.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Published ration | `livestock-ration.ts#SPECIES_RATIONS.dairy_cow` required `['tmr-ration']`, substitutes `['hay','silage','cattle-grain','mineral-mix']`; `#TMR_COMPONENTS` is the exact four-component list | source-verified |
| Completeness | `#evaluateRation` for dairy: `tmr-ration` *without* persisted `mixedComponents` is a 0.75 substitute (`RATION_INCOMPLETE`); four components present (or mixed TMR) = complete; partial = 0.75; forage-only/one line = 0.5; forbidden-component branch is species-specific (not dairy) | source-verified |
| Feed handler | `registry-livestock.ts` feed action calls `evaluateRation`; an incomplete ration is refused `PRECONDITION_FAILED`/`RATION_INCOMPLETE` unless `allowIncompleteRation` (or strict off for a non-mixed feed), returning `outputMultiplier`, `missingComponents`; persists `feedLot.components` | source-verified |
| Nightly yield cut | `livestock-husbandry.ts#herdDiscipline` (called by `advanceHerdForTick`) re-evaluates persisted `feedLot.components`: dairy `yieldMultiplier *= completeness.outputMultiplier`; `healthPenalty += (1 − outputMultiplier) * DAIRY_TMR_HEALTH_PENALTY_MAX`; emits `HUSBANDRY_DISCIPLINE` notice | source-verified |
| TMR boost | `livestock-tick-helpers.ts#productUnitsPerHead` applies ×1.1 when `fedTMRUntilYear/Day` is current | source-verified |
| Mixer calibration | `feedLot.rationOutputDebitPct` (from `tmrMix.calibrationDebitPct`) cuts both yield and gain on dairy | source-verified |
| Feed / water quantities | catalog `daily_feed_kg_per_head: 22`, `daily_water_l_per_head: 80`; consumed by `herdSufficiency` and `settleMortality`; `waterAvailabilityForHerd` derives usable share from freezing/quality/troughs | source-verified |
| Heat intake | `heatIntakeFactor` 32→38 °C slide (floor 0.7) with humidity/airflow/density/water levers; `heatFactorForHerd` adds dairy shelter relief (0.5 share) | source-verified |
| FCR / growth | `SPECIES_GROWTH_CURVES.dairy_cow` FCR 6.5, birth 40 kg → mature 680 kg, 730 days; `calibratedFeedConversionRatio` consumes the FCR | source-verified |
| Colostrum | `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS = 2`; colostrum status/feeding path uses the window; `resetColostrumForYear` rolls at the night tick | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed / schema | pass — `manage_livestock action=feed`, `colostrum`, `growth_curve` | source-verified |
| Reachable | pass — `order_input` buyable feed lines; catalog `feed` lists four components | source-verified |
| Executed | wired — tick reads persisted `feedLot.components` | source-verified |
| Effective | pass — missing line cuts yield and health (live, not label-only) | source-verified |
| Observable / recoverable | pass — `RATION_INCOMPLETE` rejection names missing components and the opt-in | source-verified |
| Settled / durable | pass — `feedLot` persisted; effect applied each Night | source-verified |
| Repeatable / economical | not probed | — |

## Findings

- No new defect in this stage. The component shortfall penalty is live on both
  yield and health; the mixer debit, TMR boost and heat intake are consumed.
- A documentation mismatch only: the catalog `feed` array lists `layer-ration`
  and `hay`/`silage` alongside `tmr-ration`, while `SPECIES_RATIONS` is the live
  authority. No behavioural impact.
- The prompt's `heatIntakeFactor` "depresses the 22 kg/day intake" is correct at
  the intake factor level; the tick applies it as a yield/health multiplier
  through `herdDiscipline` rather than a separate kg denominator.

**Stage outcome:** source-verified as implemented; runtime not re-probed.
