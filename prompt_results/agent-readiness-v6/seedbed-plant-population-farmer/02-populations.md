# Stage 2 — Populations (source-verified)

**Verdict: Partial.** The catalog conversion, band guardrails, seed inventory gate and seed-cost math are live and engine-authoritative; no default target population is supplied to `plant_field`, and the zoned path (the default opening) discards a caller-supplied target entirely.

## Complete trace

| Gate | Current source | Evidence class |
|---|---|---|
| Public tool / action / schema | `get_seed_population_guide` (`tools/registry/w3-read-tools.ts`, order 1.99, `observe`, action `get_seed_population_guide`, phase `'*'`, read-only) publishes `band`, `plantedSeedsPerAcre`, `finalStandSeedsPerAcre`, `accepted`, `unresolved`, `basis`, `enablingTool: plant_field`; `plant_field` (`registry/field-work.ts#fieldWorkToolEntries`, order 11, phase `'*'`) schema admits `seed_units`/`seedUnits`, `target_population`/`targetPopulation`/`targetPopulationPerAcre` via `schemaWithExtraArgs` + `input-schema-fallbacks.json` | source-verified |
| Registration / availability | both registered once in `observe` / `field_work`; no phase or domain prerequisite; `TOOL_BY_NAME` rejects duplicates at module load | source-verified |
| Handler | `get_seed_population_guide.invoke` calls `seedPopulationForCrop` per selected crop; `createPlantingWorkOrder` parses `seedUnits` (968–990), target (1013–1059), computes `targetUnits`, `effectiveSeedsPerAcre` and `populationFactor` (1060–1095), resolves inventory (1106–1120), prices seed (1121–1154) | source-verified |
| Engine mutation | work-order `effectData.populationFactor`, `seedUnit`, `seedUnits`, `targetPopulationPerAcre` (only when caller supplies it, 1407–1409); zoned `effectData` (2117–2156) omits the target | source-verified |
| Scheduler / Night caller | `runScheduler` charges seed at first bind only (1440–1499); `applyPlantCompletion` uses `seedRate.unit` to convert seed mass/volume to population (crop-completion.ts 1027–1044) | source-verified |
| Persisted state / invariants | `populationFactor` persists on the work-order effect and the stand; `assertStateInvariants` validates work orders and stands | source-verified |
| Observation / alert | `get_field_status` publishes `establishment.populationFactor` and `targetPlantsPerAcre` from `field.cropStand` only; `get_seed_population_guide` omits a suggested target; `population_out_of_band` warning on booking | source-verified |
| Ledger / NAV | seed debit / cash-or-inventory credit once (postPlantingSeedExpense 587–625; scheduler 1479–1495); `populationFactor` feeds `yieldPotential` → `growingCropValueCents` | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| lb/ac and bu/ac rates convert to seeds/ac | `catalog/seed-populations.ts#seedRateSeedsPerAcre` 203–221 (seeds/ac passthrough, seeds/lb, bushel weight) | source-verified | Pass |
| Broad accepted population bands refusal at catalog load | `#seedPopulationForCrop` 229–265, `#assertSeedPopulations` 268–282 | source-verified | Pass |
| Population factor capped at 1 and sub-20% seed refused | `registry-work-order-planting.ts#seedPopulationOutcome` 117–165 (`Math.min(1, seedUnits/targetUnits)`, `VALIDATION_ERROR` with `minimumSeedUnits`) | source-verified | Pass |
| Implausible caller target refused | `createPlantingWorkOrder` 1032–1058 (band midpoint × 0.1…10) | source-verified | Pass |
| Out-of-band warning published | `populationWarning` 1096–1105, appended to `warnings` 1439 | source-verified | Pass |
| Seed inventory availability enforced before charge | `input-market.ts#requireSeedInventoryForPlantOrder` 1421–1483 (`INSUFFICIENT_INVENTORY`, enabling `order_input`); consume once-keyed by work order (1489–1535) | source-verified | Pass |
| Seed cost math is engine-derived | `provisionalCropSeedCostCents` 10% of gross (`crop-valuation.ts#20-38`); actual inventory value used when lots exist | source-verified | Pass |
| Catalog default target population exists | guide publishes finalStand count only (w3 382–390); no `suggestedTargetPlantsPerAcre` | source-verified | **Fail — F-SP-02** |
| Zoned planting honors `targetPopulationPerAcre` | zoned handler never parses it; `targetPlantsPerAcre` is `null` except for transplants (2041–2043) and never persisted into `effectData` (2117–2156) | source-verified | **Fail — F-SP-04** |

**Findings:** F-SP-02 (Medium), F-SP-04 (Critical). Fixes and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md). Runtime was not re-probed.
