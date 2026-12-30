# Stage 3 — Feeding and growth

Audit date 2026-12-28. Evidence classes: `source-verified` (no `runtime-probed`).

## Scope

`manage_livestock action=feed`, `manage_livestock action=water` / `manage_water`,
`manage_livestock action=reserves`, `manage_livestock action=growth_curve`; the four-component swine
ration, inventory draw, bunk/transition/heat effects, and whether a season reaches processor weight.

## Classification

**Partially functional** (source-verified). The four-component ration is enforced and wired through
to the Night gain multiplier; heat, bunk, transition and water sufficiency all reach the tick. The
grow-out can reach market weight within 365 days by source arithmetic, but is economically
loss-making at the published anchors (see Stage 7) and `feedForGainKg` is an uncalled helper (F-06).

## Evidence matrix

Evidence-matrix context — seed: none (static; proposed `--seed 1`), ruleset `realism_v1`,
livestock detail `individual`, opening `standard`, horizon 365 days.
Evidence class for every row: `source-verified`.

| Gate | Public surface + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbols |
|---|---|---|---|---|---|---|---|---|---|
| Feed | `manage_livestock action=feed`; provider schema has 178 keys including `action`, `herd_id`, `components`, `inventoryLotId`, `quantityKg`/`quantity_kg`, `rationId`, `bunkCmPerHead`/`bunk_cm_per_head`, `transitionDays`, `moldRisk`, `allowIncompleteRation`, `rationPolicy` | `livestockToolEntries` order 81 (`manage_livestock`), phase `M/A/E`, `available: state.livestock.length > 0`, prerequisite `livestock` | `manageLivestock` → `feedLivestock` | `feedLivestock` requires water (else `WATER_EMPTY`); validates lot unit kg + ration allowed; `evaluateRation('swine', components)` against `SPECIES_RATIONS.swine` = `['cattle-grain','soy-meal','fodder-roots','mineral-mix']`; optionally rejects `RATION_INCOMPLETE`; debits every component lot equally; `assessBunkSpace`; `assessFeedHazard` (mold/abrupt switch); writes `feedLot.components`, `rationId`, `phase`, `bunkCmPerHead`, `lastRationChangeDay` | Night `advanceHerdForTick` → `herdDiscipline` → `evaluateRation`, `rationSwitchPenalty`, `heatFactorForHerd` (`heatIntakeFactor`), `assessBunkSpace` | `herd.feedLot`, `herd.feedReserveKg`, `herd.feedReserveValueCents`; `assertLivestock` validates reserves | `get_herd_status` `herdRationStatus`, `bunk`, `feedReserveKg`, cover days; Night notice "incomplete swine ration (...)" | debit `inventory` (each component lot value) / credit `inventory` (no cash); later feed cost is inventory consumed; no cash at feed time | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`; `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `#SPECIES_RATIONS`, `#assessBunkSpace`, `#rationSwitchPenalty`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` |
| Water | `manage_livestock action=water` or `manage_water` (both route to `manageLivestock` with `action='water'`); provider schema for `manage_water` includes `quantityL`, `waterAction`, `waterCheckPassed`, `tMinC`, `heatedWater` | `manage_water` registered in `livestockToolEntries` order 81.2; phase `M/A/E`; `available: state.livestock.length > 0` | `waterLivestock` | fills `waterReserveL` up to daily need (×1.5 drought cap), checks `waterSystemStatus`/`stockWaterOutage`, thaw/test/treat/repair | Night `waterAvailabilityForHerd` uses `waterFreezeFraction`, water quality, trough sizing | `waterReserveL`, `waterQuality`; invariant water >= 0 | `get_herd_status` `waterQuality`, `reserves.waterCoverDays`; `WATER_EMPTY` refusal | water fill cost posted through water ops path | `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock`; `src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd`; `src/farmbench/tools/livestock/livestock.ts#manageWater` |
| Reserves | `manage_livestock action=reserves` (provider schema 178 keys) | `manage_livestock` order 81; phase `M/A/E`; `available: state.livestock.length > 0` | `manageLivestockDepth` (`reserves` branch) | pure `reserveQualityReport` | none (read) | no mutation | feed/water cover days, quality alerts, frozen-water share | none | `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`; `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` |
| Growth curve | `manage_livestock action=growth_curve` | as above | `manageLivestockDepth` (`growth_curve` branch) | pure `speciesStageReport(herd.speciesId, ageDays, avgWeightKg)` using `weightAtAgeKg`/`SPECIES_GROWTH_CURVES` | none (read) | no mutation | `speciesStageReport` fields (stage, feed conversion, gain) | none | `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `#weightAtAgeKg` |
| Growth (real) | consequence of feed/water above | same | `feedLivestock` → reserve → Night tick | `advanceHerdForTick` → `finalizeHerdTick`: `feedConversionGainKg(feedConsumedKg / feedHeadCount, ratio)` with `series ratio = calibratedFeedConversionRatio('swine') = 3`; capped by `CALIBRATED_CAP_WEIGHT_KG.swine = 140`; `discipline.gainMultiplier` folds heat, ration completeness, bunk, phase | Night `livestock` system `advanceHerdForTick` | `herd.avgWeightKg` updated (age-curve fallback when unweighed); `advanceHerdDetail` per-head at individual detail | `get_herd_status` `avgWeightKg`, `weightEstimated`; `manage_markets action=weight` | inventory value consumed in ledger at Night; gain is biological (no cash) | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `#finalizeHerdTick`; `src/farmbench/engine/livestock-breeding.ts#feedConversionGainKg`; `src/farmbench/engine/calibrated-livestock.ts#calibratedFeedConversionRatio`, `#SPECIES_LIFECYCLE_BASELINES` |
| Heat effect | consequence of tick | same | `heatFactorForHerd` | `heatIntakeFactor(tMaxC)` reduces intake; `thermalHealthPenalty`; `herdDiscipline` notices | Night tick | health/condition updated | notice "heat stress at X C: intake down to Yx" | none | `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Bunk space | set by `feed` | as above | `feedLivestock` → `assessBunkSpace` | `assessBunkSpace` requires `BUNK_CM_PER_HEAD[swine]=30`; stored on `feedLot.bunkCmPerHead` | `herdDiscipline` applies a gain factor from the recorded seam | `feedLot.bunkCmPerHead` | `get_herd_status` `bunk` (but readout defaults `0` → false `BUNK_CROWDED`, see F-03) | none | `src/farmbench/engine/livestock-ration.ts#assessBunkSpace`; `src/farmbench/tools/registry/foundation.ts#herdStatus` |
| Ration switch | set by `feed` | as above | `feedLivestock` (`transitionDays < 7` → `abrupt`) | `assessFeedHazard` and `rationSwitchPenalty` on Night; health penalty and notice | Night `herdDiscipline` | `feedLot.lastRationChangeYearIndex/Day` | notice "abrupt ration switch still settling: acidosis watch" | none | `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` |
| Four-component ration | `SPECIES_RATIONS.swine` | same | `evaluateRation` | required `cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`; substitute `silage`; missing components cut `outputMultiplier` (completeness = present/4) | Night `herdDiscipline` multiplies `gainMultiplier` | `feedLot.components` persisted | `herdRationStatus`; notice "incomplete swine ration" | **no direct cost**; each component lot debited in `feed` | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `#evaluateRation` |

## Trace detail and source-derived arithmetic

- **Ration is enforced, not optional-by-default.** `feedLivestock` calls
  `evaluateRation('swine', components, ...)`; `SPECIES_RATIONS.swine.required` is the four-part mix
  `['cattle-grain','soy-meal','fodder-roots','mineral-mix']` (`substitutes: ['silage']`). If a
  persisted wagon mix (`persistedMix`) exists or `rationPolicy` is `strict`, an incomplete ration is
  refused with `PRECONDITION_FAILED` / `RATION_INCOMPLETE`. Otherwise the missing share is applied
  as a Night growth multiplier and an `incomplete swine ration` notice.
- **Inventory draw.** A declared multi-component feed debits every named component lot an equal
  share (`share = floor(quantityKg / components.length)`); each component must have a backed kg lot.
  `mix_tmr` is **not** a swine requirement (it is a dairy/TMR path and `TMR_COMPONENTS` is
  `hay/silage/cattle-grain/mineral-mix`, not the swine four-part card).
- **Season reachability (source-derived arithmetic).** From weaning (7 kg) to the 140 kg cap at the
  calibrated swine FCR 3 is `(140-7) × 3 = 399 kg` feed per head; at the catalog
  `daily_feed_kg_per_head = 2.5` that is ~160 days, so one 365-day season is enough to reach
  processor weight. A purchased swine herd has `purchase_age_days = 180`, so the age curve
  (`weightAtAgeKg('swine', 180) ≈ 146 kg`) and the 140 kg tick cap put it at processor weight
  immediately after the 6-day arrival standstill.
- **`feedForGainKg` has no live caller.** `calibrated-livestock.ts#feedForGainKg` (re-exported from
  `livestock.ts`) is called only by unit tests; the live growth path uses
  `feedConversionGainKg` and `calibratedFeedConversionRatio`. This is the still-open F13-01 (Low).
- **Unweighed weight fallback.** `get_herd_status` reports `avgWeightKg` from
  `DEFAULT_CULL_WEIGHT_KG['swine'] = 100` with `weightEstimated: true`, while the Night tick will
  use the age-curve weight (~146 kg). This is the F-04 weight-authority split and also means the
  `manage_markets action=weight` advice (`weightKg` unavailable) disagrees with the status read.

## Not verified

No fixed-seed dispatcher run was executed. The 160-day/365-day reachability is source-derived
arithmetic, not a probed run.

