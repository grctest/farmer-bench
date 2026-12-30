# Stage 4 — Nutrient hand-off

## What the design requires

`settleCropNutrientsAtHarvest` debits corn N/P/K and `cropNitrogenFixationFraction`
credits soybean nitrogen so the pool reconciles across seasons without a minted
credit. Source: prompt §3.4; `lat.md/nutrient-herd-detail.md#Timing and
retention`; `lat.md/crops.md#Nutrients and fertilizer`.

## Stage verdict

**Partially functional.** The corn N/P/K debit is real and is capped by the
available soil pool, and soybean does receive a real N credit that persists in
the soil across the year boundary. But the hand-off does **not** reconcile
without a minted credit: the soybean credit is a flat catalog 40 lb/ac
(≈44.83 kg/ha) added in the harvest handlers, separate from
`settleCropNutrientsAtHarvest`; `settleCropNutrientsAtHarvest` only recognizes
fixation for `alfalfa`. Soybean's in-season 60% fixation reduction plus the flat
harvest credit together create free soil N.

See [findings-and-fixes.md](findings-and-fixes.md) F-03, F-04.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Corn/P/K export uses the removal table (0.9 lb N/bu, 0.4 P2O5/bu, 0.3 K2O/bu) | source-verified | `src/farmbench/engine/nutrient-demand.ts#NUTRIENT_REMOVALS`, `cropNutrientRemovalKgHa` |
| Export above the crop's uptake is drawn from the soil pool but capped at the pool | source-verified | `crop-nutrients.ts#settleCropNutrientsAtHarvest` L328-399 |
| Uptake surplus over export returns to `activeOrganicNitrogenKgHa` / P / K pools | source-verified | same function L378-397 |
| In-season soybean N demand is reduced by 60% fixation, suppressed by high soil N | source-verified | `nutrient-demand.ts#cropNitrogenFixationFraction` L521-552; called in `crop-nutrients.ts#applyCropNutrientUptake` L242-253 |
| `settleCropNutrientsAtHarvest` applies fixation only to `alfalfa` (hard-coded) | source-verified | `crop-nutrients.ts` L343-345 |
| Soybean harvest adds a flat 40 lb/ac N credit to soil, half nitrate / half ammonium | source-verified | `crop-completion-harvest.ts` L918-940; `crop-zone-commit.ts` L866-870, L1585-1604 |
| Catalog authorization: `crop.nitrogen_credit_lb_ac` (40) with `legumeNCreditForCrop('soybean')` fallback | source-verified | `crop-completion-harvest.ts` L918-921; `crop-zones.ts#legumeNCreditForCrop` L1674 |
| Consecutive soybean does not stack the credit | source-verified | `crop-completion-harvest.ts` `field.fieldHistory?.at(-1)?.cropId !== 'soybean'` L918-921; `crop-zone-commit.ts` `priorCropId !== 'soybean'` L866-868 |
| Pools persist into the next crop year | source-verified | soil/zoneSoils persisted on `FieldState` (`crop-zone-commit.ts` L1615-1620; `crop-completion-harvest.ts` `creditedSoil`) |
| Invariants validate non-negative pools and N mass balance of the daily soil flux (not the legume credit) | source-verified | `soil.ts#validateNutrientPools`, `soil.ts#assertNutrientMassBalance` L1132-1150, called from `updateSoilWithFlux` L656-658 |
| `get_nutrient_status` reads `field.soil` only (no zone selection) | source-verified | `observability.ts#getNutrientStatus` L2726-2805 |
| `get_zone_detail` promises soil but returns no soil pools | source-verified | `observability.ts` L1268-1505 (description vs payload) |
| Committed test asserts +44.834 kg/ha on a whole-field soybean harvest | committed-artifact | `tests/unit/entity-readiness/crops-soybean.test.ts` L158-207 |

## Complete trace

| Element | Reality | Source symbol |
|---|---|---|
| Public tool / action | `harvest_field` (writes settlement at completion); `get_nutrient_status` (read) | `field-work.ts` L655; `observability.ts` L2726 |
| Schema / registration | closed schema; phase `*`; no prerequisite; `get_nutrient_status` read-only | `field-work.ts` L663; `observability.ts` L2726 |
| Handler | whole-field `createHarvestWorkOrder`; zoned `createZonedHarvestWorkOrder` | `registry-work-order-harvest.ts` |
| Engine mutation | Whole-field: `applyHarvestCompletion` → `settleCropNutrientsAtHarvest` → `creditedSoil` (+legume credit) → `withHarvestHistoryOncePerCropYear`. Zoned: `settleZonedHarvest` → `settleCropNutrientsAtHarvest` → `settlementSoil` (+legume credit) → `zoneSoils[zoneId]` | `crop-completion-harvest.ts` L857-960; `crop-zone-commit.ts` L857-870, L1585-1620 |
| Scheduler / Night caller | scheduler D/E completion (`applyCropWorkOrderCompletion` / `applyZoneDECommit`) | `scheduler/index.ts` L2660-2691 |
| Persisted state / invariants | corn export capped at pool; returned surplus → active organic N; legume credit added to total N and split nitrate/ammonium; pools validated non-negative | `soil.ts` `validateNutrientPools`; `invariants-extra.ts` soil checks |
| Observation / alert | Whole-field harvest report carries `nitrogenCreditKgHa` and `nitrogenCreditSource`; zoned harvest does not. `get_nutrient_status` shows field-level soil N/P/K, not zone pools. `get_field_status` zone rows omit soil | `crop-completion-harvest.ts` L1632-1637; `observability.ts` L2726-2805, L563-576 |
| Ledger / NAV | No cash/ledger posting for soil nutrients; value enters NAV indirectly via the harvest lot and the next crop's yield | harvest lot creation; `scoring.ts#scoreFarmRun` |
| Evidence class | source-verified; committed-artifact for the soybean test | |

## Source-derived arithmetic (not a runtime result)

- Starting soil N = 95 kg/ha (`scenario.ts#startingSoil`), confirmed by imported
  and mineralized N.
- Corn N export at 200 bu/ac = 0.9 × 200 = 180 lb/ac ≈ 201.75 kg/ha, capped by
  the available pool; P2O5 80 lb/ac, K2O 60 lb/ac.
- Soybean N export at 60 bu/ac = 0.5 × 60 = 30 lb/ac (≈33.63 kg/ha).
- Soybean harvest adds 40 lb/ac ≈ 44.83 kg/ha N, half to nitrate, half to
  ammonium, on top of the in-season 60% fixation reduction.
- Net soil N delta over a soybean year (product removed 30 lb/ac + credit 40
  lb/ac) = **+10 lb/ac** without drawing any N pool. The pool does not reconcile
  against a tracked fixation source.

## Gaps in this stage

- **F-03 (Medium):** the legume credit is minted. `settleCropNutrientsAtHarvest`
  settles a `fixation` only for alfalfa and never consumes or credits a fixed-N
  account; the soybean credit is a separate, uncapped flat add in
  `applyHarvestFieldChanges`/`applyZoneDECommit`.
- **F-04 (Medium):** the default (zoned) path stores the hand-off in
  `field.zoneSoils[zoneId]`, but `get_nutrient_status` reads `field.soil` only and
  `get_zone_detail` returns no soil pools, so the agent cannot observe the
  resulting N. Zoned harvest lots also omit `nitrogenCreditKgHa`.
- **Debit robustness:** corn export is capped at the soil pool, so an
  under-fertilized corn crop cannot overdraw soil N; the "debit" is therefore
  bounded by state rather than by the crop's demand.

