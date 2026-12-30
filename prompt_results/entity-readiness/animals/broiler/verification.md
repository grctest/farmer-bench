# Verification — broiler

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe (`bun test`, dispatcher run or live model provider) was executed.

## Source symbol anchors

All 33 prompt anchors were checked for file presence, symbol definition and export status in the cited file, and for live references across `src/` (excluding tests).

| Anchor | File | Symbol defined | Exported in cited file | Live references (non-test src files) | Note |
|---|---|---|---|---|---|
| `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | yes | yes | yes | 3 | loads `catalog/data/animals/animals.json`; broiler row present |
| `src/farmbench/engine/livestock.ts#createLivestockSystem` | yes | yes | yes | 2 | registers the `livestock` tick system |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | yes | yes | yes | 3 | broiler 2500, plus `HERD_MIN_CAPACITY_CAPS.broiler = 300` |
| `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` | yes | yes | yes | 10 | broiler 2500; consumed by `placeChicks`, `herdWelfare`, `heatFactorForHerd` |
| `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` | yes | yes | yes | 6 | broiler required: starter/grower/finisher |
| `src/farmbench/engine/livestock-ration.ts#evaluateRation` | yes | yes | yes | 7 | phase-aware for broilers (`daysSinceBirth`) |
| `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` | yes | yes | yes | 4 | health-only penalty (F-07) |
| `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` | yes | yes | yes | 5 | 32 °C onset, humidity uplift |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | 2 | daily herd tick, heat/mortality/manure |
| `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` | yes | yes | yes | 4 | per-head growth/SEIR (not chores; F-09) |
| `src/farmbench/engine/poultry.ts#setIncubatorEggs` | yes | yes | yes | 2 | 120¢/egg, 500/batch, 12 batches |
| `src/farmbench/engine/poultry.ts#advanceHatcheryNight` | yes | yes | yes | 2 | called at Night from `labor-system.ts` |
| `src/farmbench/engine/poultry.ts#placeChicks` | yes | yes | yes | 2 | `HOUSING_FULL` under the 2500 cap |
| `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | yes | yes | yes | 11 | broiler 3.5 kg / 63 d / FCR 1.8 |
| `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` | yes | yes | yes | 8 | curve shared by gate, quote and tick |
| `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` | yes | yes | yes | 6 | broiler `ready`/`not_ready` (F-06) |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 6 | the single gate across outlets |
| `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | yes | yes | yes | 3 | welfare floor, weight, capacity |
| `src/farmbench/engine/livestock-health.ts#recordTreatment` | yes | yes | yes | 9 | persists `TreatmentRecord` |
| `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | yes | yes | yes | 18 | blocks every outlet |
| `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | yes | yes | yes | 2 | natural HPAI draw, 6.2-mile zone |
| `src/farmbench/engine/livestock-welfare.ts#herdWelfare` | yes | yes | yes | 11 | bedding/health/density score |
| `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#callVetLivestock` | yes (file) | imported, not defined | **no** | 2 | actual export: `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`; the tools module maps `call_vet` to it |
| `src/farmbench/engine/care.ts#CARE_TASK_SPECS` | yes | yes | yes | 4 | feed/water/bedding/clean/vet/dispose |
| `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | yes | yes | yes | 2 | `pen_cleaning`, `tag_id` admit broiler |
| `src/farmbench/engine/predation.ts#predationRisk` | yes | yes | yes | 1 (same module) | live callers `predationRiskView` and `advancePredationNight` are in `predation.ts` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 | publishes flock/heat/withdrawal/next actions |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 7 | tick choke point + `assertSummaryInvariants` |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 147 | balanced double-entry posting |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 14 | NAV + scoring; F-01 lives here |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 17 | includes `assertLivestock`/`assertPoultryState` |
| `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` | yes | yes | yes | 1 | live in `livestock-tick.ts` via the species normaliser |
| `src/farmbench/engine/poultry.ts#poultryFlockObservation` | yes | yes | yes | 2 | used by `observe-alerts.ts` |

## Additional source findings during verification

- `plans/05-livestock.md:243` (planning prose, not shipped) states 0–14/14–28/28–63 phase windows; the engine `BROILER_PHASES` and the feed catalog both state 21/42 (F-04).
- The pre-existing report claimed `callVetLivestock` was "not exported"; that was a wrong file path, not a missing export. The symbol lives at `src/farmbench/engine/livestock/call-vet.ts:24`.
- `grep` for `live_sale_only` finds only `src/farmbench/engine/livestock-depth.ts` (the advisory `enterpriseDailyOutput` helper). No settlement path consumes it, and `livestockNavValueCents` marks broiler herds to a live quote instead (F-01).
- `grep` for `herd:heat_window` finds it only in the `layer` and `feedlot` branches of `observe-alerts.ts` (F-02).

## Source files read (broiler path)

- `src/farmbench/catalog/animals.ts`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/catalog/data/animals/animals.json`, `src/farmbench/catalog/data/products/feed.json`, `src/farmbench/catalog/data/products/livestock.json`
- `src/farmbench/engine/livestock.ts`, `livestock-constants.ts`, `livestock-ration.ts`, `livestock-growth.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock-detail-tick.ts`, `livestock-cohorts.ts`, `livestock-husbandry.ts`, `livestock-health.ts`, `livestock-disease.ts`, `livestock-welfare.ts`, `livestock-processing.ts`, `livestock-sale-gate.ts`, `livestock-breeding.ts`, `livestock-value.ts`, `livestock-depth.ts`, `livestock-reportable.ts`, `livestock-disease.ts`, `livestock/call-vet.ts`
- `src/farmbench/engine/poultry.ts`, `species-husbandry.ts`, `care.ts`, `routine-husbandry.ts`, `predation.ts`, `calibrated-livestock.ts`, `housing.ts`, `manure-storage.ts`, `market-system.ts`, `clock.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`, `zone-observability.ts`, `state/invariants.ts`, `state/invariants-livestock.ts`, `state/foundation-seams.ts`, `labor-system.ts`
- `src/farmbench/tools/livestock/livestock.ts`, `registry-livestock.ts`, `registry-livestock-sales.ts`, `registry-livestock-husbandry.ts`, `registry-livestock-followups.ts`, `registry-livestock-depth.ts`
- `src/farmbench/tools/registry/poultry.ts`, `species-husbandry.ts`, `markets.ts`, `manure.ts`, `manure-storage.ts`, `animal-care.ts`, `housing.ts`, `inputs.ts`, `registry.ts`
- `src/farmbench/engine/grade-discounts.ts`, `market-sale-paths.ts`, `animal-enterprises.ts`

## `lat.md` references read

| Reference | Resolved |
|---|---|
| `lat.md/livestock.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/catalog.md` | yes |
| `lat.md/catalog-loaders.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/lat.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Summary

- Anchors checked: 33; missing files: 0; missing definitions in the cited file: 0; exported from the cited file: 32/33 (the 1 exception is the `callVetLivestock` mis-citation — the symbol is exported from `engine/livestock/call-vet.ts`).
- Runtime probe: not performed (operator authorization required); all claims are `source-verified`.
- Scoring/NAV: `herdConditionCents` is the only realised-before-sale path found (F-01).
