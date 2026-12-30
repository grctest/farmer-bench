# Stage 03 — Ration and nutrition (good and bad)

**Verdict: Partially functional (source-verified).**

Complete layer ration, cattle-grain substitute, switch penalty and heat intake
are live. `layerFeedIndex` is live but only on the feed-cost path, not in the
nightly tick (L-F3).

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Layer ration spec | `get_livestock_guide` (`ration: {required, substitutes}`) | `SPECIES_RATIONS.layer` = `{required:['layer-ration'], substitutes:['cattle-grain']}` | guide echoes it | — | — | guide response | — | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` | source-verified |
| Complete-rration scoring | `manage_livestock action=feed` | `evaluateRation('layer', components)` | `complete` → outputMultiplier 1; missing → 0.45; substitute-only → 0.7 | `herdDiscipline` reads `feedLot.components` each Night | `herd.feedLot.components` | `RATION_*` alerts / `incomplete … ration` notice | feed reserve value | `livestock-ration.ts#evaluateRation`; `livestock-husbandry.ts#herdDiscipline` | source-verified |
| Cattle-grain substitute | `manage_livestock action=feed` | allowed via `substitutes` | `evaluateRation('layer',['cattle-grain'])` → `substituteOnly: true, outputMultiplier: 0.7`; tick applies `×0.85` yield (substitute branch) | tick | `feedLot` | notice "incomplete layer ration" | — | same | source-verified |
| Switch penalty | `manage_livestock action=feed` | stamps `lastRationChangeYearIndex/Day` | `rationSwitchPenalty` active for 7 days, `healthPenaltyPerDay: 0.6`; applied in `herdDiscipline` health penalty | tick health | `feedLot.lastRationChange*` | "abrupt ration switch still settling" notice | — | `livestock-ration.ts#rationSwitchPenalty`; `livestock-husbandry.ts#herdDiscipline` | source-verified |
| Intake drives output | — | tick `feedSufficiency` | `productUnits` accrual `head * unitsPerHead * productionSufficiency`; `updateLivestock` | `advanceHerdForTick` | `feedReserveKg`, `productUnits` | `productUnits`, `feedReserveKg` observation | feed consumption, mortality shortfall | `livestock-tick.ts#advanceHerdForTick`; `livestock.ts#updateLivestock` | source-verified |
| Starvation condition loss | — | `feedSufficiency < 1` | health −2.5/tick when starved; `conditionDrift` | tick | `healthPct`, `conditionScore` | alerts | — | `livestock-tick-helpers.ts#settleMortality` | source-verified |
| Seasonal feed index | `manage_livestock action=feed` | `layerFeedIndex(cropDay)` | adjusts feed cost (§cost path, `layerFeedAdjustment`) | — | — | `layerFeedIndex` echoed in feed result | feed cost | `livestock-ration.ts#layerFeedIndex`; `registry-livestock.ts` lines ~932/1099 | source-verified |
| Heat intake factor | — | `heatIntakeFactor(runWx.tMaxC)` | applied to yield/gain each Night (managed and unmanaged layers) | tick | `thermalFactor` | `HERD_ATTRITION` notice | realized loss | `livestock-ration.ts#heatIntakeFactor`; `livestock-tick.ts#advanceHerdForTick` | source-verified |

## Trace

1. `SPECIES_RATIONS.layer` requires `layer-ration`; `cattle-grain` is the only
   substitute.
2. `evaluateRation` returns `{completeness, missing, complete, substituteOnly,
   outputMultiplier}`. A complete layer ration scores 1.0, cattle-grain-only
   scores 0.7 (further scaled by the 0.85 substitute tick factor).
3. `herdDiscipline` consumes the persisted `feedLot.components` nightly; the
   `rationSwitchPenalty` (7-day acidosis window, 0.6 health/day) is applied when
   a ration change is too recent.
4. Intake is consumed by `updateLivestock` through `productionSufficiency =
   min(feedSufficiency, waterSufficiency)`; shortfall lowers egg units,
   degrades condition and triggers shortfall mortality.
5. `day`-based `layerFeedIndex` cosines ±6% cost around 1.0 (winter peak, summer
   trough) and is applied on the feed purchase action.

## Gap

- `layerFeedIndex` is not read inside `advanceHerdForTick`; it only affects the
  `manage_livestock action=feed` cost. Seasonal feed cost is therefore only
  realized when the agent feeds through that action. (L-F3)
