# Verification — honey-bee colony

Source re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. Evidence class: `source-verified` only. No runtime probe, no `bun test`, no full check chain, no live model provider.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | yes | yes | yes | catalog loader |
| `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` | yes | yes | yes | catalog + buy schema |
| `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/engine/bees.ts#updateColony` | yes | yes | yes | `createApiarySystem` |
| `src/farmbench/engine/apiary-gates.ts#splitGate` | yes | yes | yes | alert + split handler + quality |
| `src/farmbench/engine/bees.ts#deriveWinterRisk` | yes | yes | yes | observation + quality |
| `src/farmbench/engine/bees.ts#consumeColonyWater` | yes | yes | yes | `createApiarySystem` |
| `src/farmbench/engine/bees.ts#hiveMoveStress` | yes | yes | yes | `manageBeesPlace`/reposition |
| `src/farmbench/engine/bees.ts#pollinationFactor` | yes | yes | yes | `canonicalPollinationFactor` |
| `src/farmbench/engine/bees.ts#effectiveHives` | yes | yes | yes | agronomy, harvest, contract |
| `src/farmbench/engine/bees.ts#forageWeatherFactor` | yes | yes | yes | `canonicalPollinationFactor` |
| `src/farmbench/engine/bees.ts#apiaryBloomActive` | yes | yes | yes | tick, alerts, observation |
| `src/farmbench/engine/apiary-quality.ts#honeyGrade` | yes | yes | yes | harvest, sale |
| `src/farmbench/engine/apiary-quality.ts#honeyGradeFromHiveState` | yes | yes | yes | sale, disposal, quality |
| `src/farmbench/engine/care.ts#CARE_TASK_SPECS` | yes | yes | yes | herd care (no apiary row) |
| `src/farmbench/engine/predation.ts#predationRisk` | yes | yes | yes | livestock (no hive seam) |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | sale outlet (honey delegated) |
| `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | yes | yes | yes | herd sale gate |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatcher/status |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | tick hub |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | all apiary settlements |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | run scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | snapshot/commit boundary |
| `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | yes | yes | yes | wired at `invariants.ts:175` |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | `observe-views`, `foundation` siting |
| `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents` | yes | yes | yes | `manageBeesWater` |
| `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L` | yes | yes | yes | water haul cost |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | yes | drought dearth gate |
| `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | yes | yes | yes | certification validation |

Correction versus the prior report: `assertApiaryContracts` is **not** missing — it is exported from `invariants-livestock.ts` and imported/wired into the invariant hub in `invariants.ts`. The prompt's `invariants.ts#assertApiaryContracts` pointer is a doc-pointer drift (F-06).

## Source files cited

- `src/farmbench/catalog/animals.ts`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/catalog/loader.ts`, `src/farmbench/catalog/apiary.ts`
- `src/farmbench/catalog/data/apiary/apiary.json`, `catalog/data/animals/animals.json`, `catalog/data/products/bee_supply.json`, `catalog/data/products/livestock.json`
- `src/farmbench/engine/bees.ts`, `engine/bees-winter-storage.ts`, `engine/bees-mite-constants.ts`, `engine/apiary-gates.ts`, `engine/apiary-quality.ts`, `engine/apiary-booking-fee.ts`, `engine/apiary-harvest-capacity.ts`
- `src/farmbench/engine/calibrated-livestock.ts`, `engine/agronomy.ts`, `engine/agronomy-field-weather.ts`, `engine/crop-completion-harvest.ts`, `engine/crop-zone-commit.ts`, `engine/pollination-crops.ts`
- `src/farmbench/engine/food-safety.ts`, `engine/livestock-sale-gate.ts`, `engine/livestock-health.ts`, `engine/active-domains.ts`, `engine/labor-system.ts`, `engine/care.ts`, `engine/predation.ts`
- `src/farmbench/engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/scoring.ts`, `engine/tick.ts`, `engine/systems.ts`, `engine/ledger.ts`
- `src/farmbench/engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`
- `src/farmbench/tools/livestock/apiary.ts`, `tools/livestock/livestock.ts`, `tools/livestock/registry-livestock.ts`, `tools/livestock/registry-livestock-bees.ts`, `tools/livestock/registry-livestock-bees-actions.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/livestock/registry-apiary-contracts.ts`, `tools/livestock/registry-apiary-harvest.ts`, `tools/livestock/registry-apiary-upkeep.ts`, `tools/livestock/bees.ts`
- `src/farmbench/tools/registry/foundation.ts`, `tools/registry/quotes.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/input-schema-fallbacks.json`, `tools/registry-types.ts`
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`

## lat.md references

All 24 prompt-named `lat.md` files resolve (`catalog`, `catalog-domains`, `catalog-loaders`, `livestock`, `livestock-systems`, `persistence`, `persistence-formats`, `state-seams`, `crops`, `weather`, `environmental-systems`, `scheduler`, `machinery-labor`, `marketing-channels`, `events-markets`, `finance`, `compliance-trade`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `enterprise-economics`, `scoring`, `invariants`, plus `tools`).

## Ad-hoc read-only probes used to confirm wiring

These were pure module imports in a throwaway script (not a dispatcher/tick run), used only to confirm catalog values and provider-visible registration:

- `loadCatalogBundle()` → `bees` animal row with `purchase_price_cents_per_head: 25000`; `apiary.colony` with `max_colonies: 30`, `hive_value_cents: 25000`, `starting_population: 20000`, `starting_health_pct: 80`, `starting_mite_level: 0.1`, `nectar_season_start_day: 60`, `nectar_season_end_day: 240`, `winter_feed_target_kg: 15`, `mite_treatment_days: 42`, `mite_post_treatment_withdrawal_days: 14`, `annual_queen_failure_probability: 0.175`, `queenless_population_loss_per_week: 0.075`, `requeening_recovery_days: 25`, `near_bloom_placement_factor: 1.15`, `spray_drift_exposure_probability: 0.1`, `spray_drift_health_loss_points: 5`.
- `providerVisibleTools()` → 533 tools; apiary/bees domain tools: `get_bee_treatment_guard`, `clear_honey_residue`, `assess_hive_siting`, `manage_bees`, `get_apiary_quality`.
- `findTool('manage_bees')` → one registry entry, `domain: apiary`, `phase: M/A/E`, no `available`/`prerequisite` (establish callable with zero apiary).
- `findTool('buy_livestock').inputSchema.properties.species` → enum excludes `bees` (F-02).

## Summary

- Anchors checked: 29; missing: 0.
- `assertApiaryContracts` corrected to `invariants-livestock.ts` (wired, exported).
- guard paths verified in source; no runtime probe executed.
- Evidence classes: 100% `source-verified`; 0 `runtime-probed`.
