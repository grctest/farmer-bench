# Stage 1 — Identity, catalog and discovery

**Result: fully functional.** Gates E/R/X/F/O/S/P pass (source-verified).

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Catalog ID `sorghum`, name `Sorghum (millet)` | `catalog/data/crops/sorghum.json#id/#name` | source-verified |
| Loader/finder resolve it | `catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` (guarded by `isCatalogCropId`) | source-verified |
| Closed 17-id union includes it | `catalog/schemas.ts#CROP_IDS` (line 50) | source-verified |
| 70,000 seeds/ac; 0.85 final stand | `catalog/data/crops/sorghum.json#planting.seed_rates/#typical_final_stand_fraction`; `catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |
| GDD 10 / 38 / 1,300; stubble + storage flags | `sorghum.json#gdd/#flags`; `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS` | source-verified |
| 110 bu/ac ceiling; 450¢/bu (corn 460¢/bu) | `sorghum.json#yield_ceiling/#base_price`; `corn.json#base_price` | source-verified |
| Variety resolves to 1,300 GDD, drought 0.9 | `engine/varieties.ts#VARIETIES` (`sorghum-1300gdd`), `#varietiesForCrop` | source-verified |
| IP programme published on the guide | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`ip_sorghum`); `tools/registry/observability.ts#getCropGuide` (filter at 1812) | source-verified |
| Explicit shallow Ky, selected, flatter than corn | `engine/yield.ts#WATER_STRESS_KY.sorghum = {overall:0.65}`, `#waterStressCropIdFor`, `#waterStressStageFor` (sorghum → `overall`), `#kyForCropStage` | source-verified |
| Ky consumed live (hedge is real) | `engine/agronomy.ts#etWaterQualityFactor` → `#etWaterQualityCounterfactual` → `engine/yield.ts#etDeficitYieldFactor` at `agronomy.ts:1946`; counterfactual helper consumed at `agronomy.ts:190` | source-verified |
| Ky published to agent | `engine/agronomy.ts#waterStressKyDiagnostics`, callers in `tools/registry/observability.ts:944`, `engine/observe-alerts.ts:1622`, `engine/observe-views.ts:3863` | source-verified |

## Full trace

- **Public tool/action and schema.** `get_crop_guide` (domain `observe`, action
  `get_crop_guide`, phase `*`, order 7.5) accepts `crop`/`cropId`/`crop_id`
  (`stringArgAny`, defaults `corn`); `get_field_status` (domain `observe`, order 1.5,
  phase `*`, `cursor`/`offset`/`limit`, `field_ids`, `include_zones`). Generated
  provider schemas come from `tools/registry.ts#TOOL_REGISTRY` → `fallbackInputSchema`
  / `canonicalizeProviderSchema`; `exportToolSchemas` is the projected view.
- **Registration/availability.** Single registry entry with duplicate-name throw at
  construction (`tools/registry.ts#TOOL_BY_NAME`, line 912); `providerVisibleTools`
  filters `placeholder`/`agentSafe` (`#isAgentAdmitted`); `availableToolsForState`
  applies phase/domain gates. Both reads are phase `*`, so always reachable.
- **Handler.** `tools/registry/observability.ts#getCropGuide` invokes
  `findCropDefinition`, `cropCalendarWindow`, `finalPlantingDayForCrop`,
  `specialtyCropEconomicsBand`, `varietiesForCrop`, grain-handling profile lookup.
- **Engine mutation.** None (read-only). No ledger/NAV settlement.
- **Scheduler/Night caller.** n/a for identity reads; the *consumption* of Ky is in
  the per-phase agronomy system (`engine/tick.ts#CANONICAL_SYSTEM_ORDER` slot
  `agronomy`), not in a read tool.
- **Persisted state/invariants.** The stand stamp `waterStressKyStage` /
  `etDeficitFactor` is written by `agronomy.ts:1960-1988` and validated through
  `engine/state/invariants.ts#assertStateInvariants` via `runTick`.
- **Observation/alert.** `get_field_status` publishes `waterStressKy`,
  `kyStageFallback`, `etDeficitMm`; `observe-alerts.ts:1615` raises a medium
  water-stress alert with advisory label and `livePath: WATER_STRESS_KY`.
- **Ledger/NAV.** Identity itself posts nothing. Standing/lot value flows to NAV
  through `engine/scoring.ts#collectRawSums` (`inventory`, `growingCropValueCents`).

## Source-derived conclusion

The drought hedge is **not** a missing-entry fallback: the entry exists, is selected
for `sorghum` at every stage (`waterStressStageFor` returns `overall`), and is applied
live as `1 − 0.65 × (1 − ETa/ETm)`, strictly shallower than corn's
`1 − 1.3 × (1 − ETa/ETm)` overall and `1 − 1.5 × …` at VT/R1. An entry producing a
curve as harsh as corn's would be a Critical finding; it is not present.

## Historical lead / not re-reported

Prior SG-01 (provenance estimate/low) is restated as SG-09 (Low) below. No prior
identity finding is open.
