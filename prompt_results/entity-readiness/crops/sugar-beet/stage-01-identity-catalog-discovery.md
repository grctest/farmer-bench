# Stage 01 — Identity, catalog and discovery

**Verdict: Functional (source-side)** — exposed, reachable and effective; no runtime probe.

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Catalog file loads as `sugar_beet`; `CROP_IDS` includes it; one registry entry each for the sugar-beet tools | `catalog/crops.ts#loadCropCatalog`, `catalog/schemas.ts#CROP_IDS`, `tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Exposed | Display name `Sugar beets`; `flags: ["root_crop"]`; `base_price` 4,800¢/t cooperative contract; GDD base 4.4 / upper 30 / 1,550 °C-days; planting Mar 25–Apr 30, optimal Apr 1–20; harvest Sep 20–Nov 15; `final_planting_days` 130 (via `FINAL_PLANTING_DAYS`); 55,000 seeds/ac + 0.65 stand | `catalog/data/crops/sugar_beet.json`, `engine/timing-curves.ts#FINAL_PLANTING_DAYS`, `catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |
| Exposed | `CONTRACT_GATED_CROPS` and `SPECIALTY_CROP_IDS` both include `sugar_beet`; `get_crop_guide` reports `rootCrop: true`, `specialtyCrop: true`, `finalPlantingDay: 130`, `rootContractTerms.withoutContractFactor: 0.8` | `engine/timing-curves.ts#CONTRACT_GATED_CROPS`, `catalog/crops.ts#SPECIALTY_CROP_IDS`, `tools/registry/observability.ts#getCropGuide` | source-verified |
| Reachable | Tools are `phase: '*'` and in `observe` domain; no placeholder/shadow registration. `get_field_status` is reachable with no prior state. | `tools/registry/observability.ts` (`order 7.5`, `order 1.5`) | source-verified |
| Executed | `get_crop_guide` returns `plantingWindow`, `optimalWindow`, `harvestWindow`, `toMaturityGDays` (window) and `sugarBeetNote` (sugar 11–21%, tare 4–20%, grade bands, value factor 0.75–1.2) | `tools/registry/observability.ts#getCropGuide` (~2209) | source-verified |
| Effective | `get_field_status` publishes `gddTarget` 1550, `gddAccrued`, `stage`, `emergedPlantsPerAcre`, and a `sugarBeetQuality` projection (sugar/tare/grade/valueFactor) from live stand + soil state | `tools/registry/observability.ts:1021-1047` | source-verified |
| Observable | `get_field_status` publishes `contractSettlement` with `mode` (`contract`/`spot_fallback`) and `fallbackFactor: 0.8`, plus the field's planting/harvest window run-days | `tools/registry/observability.ts:879-897,1087-1135` | source-verified |
| Effective | `SPECIALTY_PROGRAMME_TERMS` contains no sugar-beet programme (the coop channel is `coop_contract` in `markets.json`, not a specialty programme) | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `catalog/data/markets/markets.json` | source-verified |

## Loop trace

- Discovery: `get_crop_guide` (action `get_crop_guide`, `phase: '*'`) → `findCropDefinition` → catalog row → publishes windows/GDD and `sugarBeetNote`.
- Field read: `get_field_status` → `fieldProjection` → `sugarBeetQuality` (`engine/crop-quality.ts:345`) with live `cumulativeQuality`, `field.soil.nitrogenKgHa`, `soilWaterFraction(field)` and `standingHarvestDelayDays`.
- Persistence/invariants: no writes; `ndjson` state untouched. `assertStateInvariants` validates `cropQuality`/`storageQuality` bounds when present (`invariants-sensing-marketing-water.ts:150-200`).
- Ledger/NAV: none (read-only).

## Notes

- The sugar-beet catalog is the only crop flagged `root_crop` besides potato and shares the root weight unit ('t'), so `isRootWeightLot`/`rootStorageSettlementDock` paths engage.
- `SPECIALTY_CROP_IDS` is a second flag; because no specialty programme targets sugar beet, `sign_specialty_contract` is not a sugar-beet outlet.
- `get_crop_guide` publishes `enablingTool: 'sign_forward_contract'` for the contract note; that name is not a registered tool (F-08). The `rootContractTerms.enablingTool` in the same guide correctly says `sign_marketing_contract`.

## Relevant findings

- F-08 (Medium): `sign_forward_contract` enabling-tool name is unregistered.
