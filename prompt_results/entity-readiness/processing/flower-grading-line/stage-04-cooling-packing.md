# Stage 4 — Cooling and packing quality preservation

**Verdict: Partial (High FG-05; Medium FG-03).** Evidence: **source-verified**.

## Complete trace

| Gate | Evidence | Exact symbol / location | Class |
|---|---|---|---|
| Cooling tool | `manage_storage action=hold_flowers` (registered as `hold_produce` alias) writes cooler-derived setpoints + `storageStructureId` onto the lot; caller temperature/humidity/grade/price ignored. | `tools/registry/storage.ts#holdFlowers` (`:1758-1809`, action at `:2391`); `enabling-tool-aliases.ts` (`hold_flowers → hold_produce`) | source-verified |
| Cooling capacity | Serviceable flower cooler required (`COOLING_REQUIRED`), bunch capacity enforced (`COOLER_FULL`); `FLOWER_COOLER_CAPITAL_CENTS = 400_000` single authority; build spec fixed id/cost. | `infrastructure-assets.ts#flowerCoolingGate` (`:435`), `#flowerCoolerCapacityGate` (`:506`), `#FLOWER_COOLER_CAPITAL_CENTS` (`:368`), `#FLOWER_COOLER_BUILD_SPEC` (`:370`) | source-verified |
| Quality preservation | Night decay reads cooler setpoints (or lot setpoints) and spoilage factor; a cool held lot keeps grade while a warm/no-cooler lot decays to cull (24 C / 55% RH fallback). | `crop-quality.ts#advanceStoredCropQuality` (`:1296-1333`); `flower-quality.ts#advanceFlowerQuality` (`:153-209`), `NO_COOLER_*` (`:145-146`) | source-verified |
| Packing | No pack stage on the grading bench. Value-added `packaged` flag adds 3c/kg consumable cost and +7 days shelf life on `processed_*` finished goods only. | `value-added-processing.ts#processValueAddedBatch` (`:892, 1025-1027, 1074-1080`) | source-verified |
| Cull upgrade by packing | None: grade is copied/derived, never raised by `packaged`; cull culled at processing tool. | `value-added-processing.ts:1120-1125`; `tools/registry/value-added-processing.ts:64-80` | source-verified |
| Night caller | `advanceProcessingNight` runs in `labor-system.ts#runNightDomainPasses`; flower decay runs through `advanceStoredCropQuality` from `agronomy.ts`. | `labor-system.ts:533`; `agronomy.ts:2196` | source-verified |
| Observation | Cooler alerts (`COOLING_REQUIRED` / `COOLER_FULL`) and `VALUE_ADDED_PENDING_EXPIRY_DAYS` shelf-life rows; no line-level "cooled/packed" state. | `observe-alerts.ts#flowerCoolerAlerts` (`:2666`), `#valueAddedAlerts` (`:2229`) | source-verified |

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| Cool step uses persisted temperature/RH | Yes (separate cooler seam) | `holdFlowers`, `advanceStoredCropQuality` |
| Correct cool preserves shelf life; warm degrades at Night | Yes | `advanceFlowerQuality` |
| Pack step inside the line | **No** (only `packaged` on value-added batches) | `processValueAddedBatch` |
| Cull not upgraded by packing | Yes | grade copy/cull gate |
| Packaging cost posted from source truth | Yes for value-added (3c/kg), absent for bench | `value-added-processing.ts:1025-1027` |

**Fix:** FG-05 — fold `cool` and `pack` into `flower_grading_line` stages so a single batch records holding setpoints and packaging state; FG-03 — expose the required cool/pack chain and enabling tools in `get_value_added_status`.
