# Stage 2 — Site and soil: best and worst ground

Dry beans see live soil-class, pH, trafficability, compaction, stone and microclimate reads before commitment, but the advertised shared Sclerotinia pressure from a preceding sunflower crop has no live implementation.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Soil texture/field capacity/wilting point/trafficability/ph/stone exposed pre-commit | source-verified | PASS | `tools/registry/observability.ts:245-306`; `engine/soil.ts#isTrafficable#phQualityFactor#soilTrafficabilityReason` |
| Soil-class yield multiplier + grading factor reach settlement | source-verified | PASS | `engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT#soilGradingQualityFactor`; `engine/crop-completion.ts:921-942` |
| Compaction, stone, drainage, per-field rain/hail and trafficability read | source-verified | PASS | `observability.ts:270-306`; `engine/weather.ts#fieldWeather#hailDamageForField` |
| Rotation interval 3 enforced (same crop) | source-verified | PASS | `engine/crop-quality.ts:525-541,567-589`; `tools/registry-work-order-planting.ts:121-138` |
| Soybean/alfalfa/cover predecessor returns +2% quality credit | source-verified | PASS | `crop-quality.ts:354-355` |
| Sunflower → dry-bean Sclerotinia pressure | source-verified | **FAIL (DB-03)** | `crop-quality.ts:567-589,616-633`; no `sclerotinia` symbol in `src/` |
| Stone penalty for dry-bean harvest | source-verified | PARTIAL | `soil-grading.ts:173-176` (`STONE_SENSITIVE_CROPS` = potato, sugar_beet) |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (phase `*`, read-only; `field_ids`/`fieldIds`/`fieldId`, `include_zones`, `cursor`, `limit`≤25) publishes `soilClass`, `ph`, `stoneLoad`, `compaction`, `trafficable`, `trafficabilityReason`, `drainage`, `waterFilledPoreSpace`, `rainMmLast24h/48h`, `hailDamagePct`, `frostDamagePct`, `fieldHistory` (`observability.ts:182-362`). `plant_field` (field_work, phase `*`) requires `field_id`/`fieldId`, crop and `seed_units` alternatives (`registry.ts:262-276`).
- **Registration/availability predicate.** Single registration each (`registry.ts:380-441,498-522`). `get_field_status` is phase `*`; `plant_field` is phase `*` and available in the standard opening.
- **Handler.** `getFieldStatus` maps `describeManagementZoneSeam` and soil rows; `plant_field` routes to `createPlantingWorkOrder` (`field-work.ts:90-114`), which calls `collectPlantingWarnings` for rotation interval/inoculum, plough-pan and stone warnings (`registry-work-order-planting.ts:91-198`). The inoculum value comes from `diseaseIntervalInoculum`, which uses `yearsSinceCrop(history, cropId)` — same crop only.
- **Engine mutation.** No mutation at read. Planting creates a work order; on completion, soil class/lime/stone/water-filled pore space feed `soilGradingQualityFactor` (`crop-completion.ts:921-942`) and a `cropStand` with establishment factors is written. Soil physics live in `soil.ts#createSoil#updateSoilWithFlux#waterStress#nutrientSufficiency`.
- **Scheduler/Night caller.** `createSchedulerSystem` executes bound planting/harvest orders and gates completion (`systems.ts:166`; `scheduler/index.ts#runScheduler`, `:1674` `applyCropWorkOrderCompletion`). Night soil flux runs in `updateSoilWithFlux`.
- **Persisted state + invariants.** `field.soilClass`, `field.stoneLoad`, `field.compaction`, `field.lime`, `field.fieldHistory` and drainage seam; `assertStateInvariants` checks safe quantities and storage compatibility (`invariants.ts:89,370-420,807-808,975`). History is bounded to four seasons for observation.
- **Observation/alert.** `get_field_status` publishes all of the above; `buildObservation` publishes alerts/deadlines/opportunities (`observe.ts:1669,1731`). Missing: any explicit Sclerotinia/sunflower-pressure readout — agent must infer from raw `fieldHistory`.
- **Ledger/NAV settlement.** Soil quality enters graded lot value at harvest (`crop-completion.ts:921-942,1140-1185`); land and soil condition enter NAV via `scoring.ts` inventory/growing buckets (`:452-454,962`). No separate site payment at discovery.
- **Exact source symbols.** `engine/soil.ts#isTrafficable#phQualityFactor#soilTrafficabilityReason#fieldCapacityMmForTexture#waterStress`, `engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT#soilGradingQualityFactor#STONE_SENSITIVE_CROPS`, `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS#rotationPathogenPressure#diseaseIntervalInoculum#refinedRotationQualityFactor`, `engine/field-history.ts#rotationAcceptance`, `tools/registry/observability.ts#getFieldStatus`, `tools/registry-work-order-planting.ts#collectPlantingWarnings`.
- **Evidence class.** Soil reads: source-verified. Catalog rotation interval 3: committed-artifact. Sclerotinia absence: source-verified negative finding. No runtime probe.

## Gate notes

Exposed/Reachable/Executed PASS; Effective **PARTIAL** (cross-pathogen pressure absent, DB-03); Observable **PARTIAL** (no explicit pathogen readout); Settled PASS; Repeatable PASS.

## Stage verdict

**Partially functional.** The best/worst-ground physics is live and observable; the dry-bean-specific sunflower Sclerotinia memory is not implemented.
