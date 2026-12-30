# Stage 2 — Site and soil: best and worst ground

**Stage verdict:** Partially functional. Soil class, pH, trafficability, compaction and the
rotation interval all reach the alfalfa decision path; the stone penalty is advertised but never
priced for alfalfa (F-15).

## Public tool/action and schema

| Tool | Action | Where | Notes |
|---|---|---|---|
| `get_field_status` | `get_field_status` | `registry/observability.ts:504` | emits `soil`/`trafficabilityReason`/`stoneLoad`/`compaction` |
| `get_soil_report` | read | `registry/observability.ts` | soil test/readout |
| `plant_field` | `plant` | `field-work.ts:255` | refuses untrafficable field unless `trafficOverride` |
| `harvest_field` | `harvest` | `field-work.ts:655` | same trafficability gate |
| `soil_test` | `soil_test` | `field-work.ts:1072` | refreshes lime/test state |

## Closed loop trace

| Step | Symbol | Evidence |
|---|---|---|
| Soil class yield multiplier | `soilClassYieldMultiplier(field.soilClass)` → `plantingFitness`/`yieldPotential` in `crop-completion.ts:835`, `crop-zones.ts:527` | source-verified |
| pH quality | `phQualityFactor(cropNutrients.soil.ph)` folded into `nutrientQuality` in `agronomy.ts:2052` (whole-field) and `agronomy.ts:2343` (zoned) | source-verified |
| Trafficability | `isTrafficable(cropNutrients.soil)` gates GDD accrual in `agronomy.ts:1491`; `field.trafficable` gates `harvestGateOutcome` and `plant_field` | source-verified |
| Trafficability reason | `soilTrafficabilityReason(field.soil)` published at `registry/observability.ts:672` / `:2664` | source-verified |
| Compaction | `compactionAfterPass` at planting (`crop-completion.ts:1203`), relief at `agronomy.ts:1614`, yield factor at `agronomy.ts:1866` | source-verified |
| Rotation interval 3 | `ROTATION_INTERVAL_YEARS['alfalfa'] = 3` (`crop-quality.ts:1784`) consumed by `rotationPathogenPressure` (uses `interval` to size recent records) | source-verified |
| Pathogen pressure live | `rotationPathogenPressure` called inside `refinedRotationQualityFactor` (`crop-quality.ts:712`), which feeds `managementQuality` in `agronomy.ts:2070` and zoned `agronomy.ts` | source-verified |
| +2% legume rotation credit | `rotationQualityCreditEligibleSuccessor` (excludes canola) and `factor *= 1.02` in `refinedRotationQualityFactor` (`crop-quality.ts:706`) | source-verified |
| Stone load read | field status publishes `stoneLoad`; `crop:stone_load:<field>` alert raises when `stoneLoad > stoneCeilingByCrop(cropId)` | source-verified |
| Stone settlement | `isStoneSensitiveCrop('alfalfa')` is **false** (`soil-grading.ts:264-305`), so `stoneDockage` (harvest completion `:994`) and rock-ingestion damage (`:575`) are both skipped for alfalfa | source-verified |

## Engine mutation and persistence

Soil is persisted per field (`field.soil`, `field.compaction`, `field.stoneLoad`,
`field.soilClass`) and updated by `agronomy.ts` through `createAgronomySystem` every phase.
Rotation history is attached by `withFieldHistory` / `appendZoneHistory` once per
`(cropId, yearIndex)` and capped to the last four seasons (`field-history.ts`).

## Observations / alerts / enabling tools

- `get_field_status` publishes soil pH, water fraction, `trafficabilityReason`, `stoneLoad`,
  `compaction`, `weedSeedbank`, and the rotational quality context.
- The stone alert names `start_work_order` as an enabling tool but marks
  `settlementInput: false`; for alfalfa nothing in settlement consumes the reported
  `bruiseRiskPct`.

## Evidence matrix

| Requirement | Result | Evidence class |
|---|---|---|
| Soil class multiplier reaches planting | pass | source-verified |
| `phQualityFactor` reaches daily quality | pass | source-verified |
| `isTrafficable` gates planting/harvest/GDD | pass | source-verified |
| `soilTrafficabilityReason` shown pre-commit | pass | source-verified |
| Compaction persisted and priced | pass | source-verified |
| Stone penalty priced for alfalfa | **fail (F-15)** | source-verified |
| Rotation interval 3 enforced through pathogen pressure | pass | source-verified |
| Preceding alfalfa +2% bonus to next crop | pass (also self-applies — F-13) | source-verified |
| `rotationPathogenPressure` live across multi-year stand | pass | source-verified |

## Worst/best ground behaviour

- **Best:** deep/well-drained (no waterlogging), pH near neutral (`phQualityFactor`), low
  compaction, low stone load, no hail-swath/frost-pocket microclimate (`fieldWeatherProfileForField`).
- **Worst:** waterlogged (`waterloggingStressFactor`), acid (`phQualityFactor`), compacted
  (`compactionAfterPass`/relief), or shallow/trafficability-blocked (`isTrafficable`), plus a
  frost pocket / hail swath from `microclimateForIdentity`/`hailSwathIntensity`.
- **Stone gap:** stony ground raises a `crop:stone_load` alert but is not priced on alfalfa.

## Gaps carried forward

- **F-15 (Medium):** the stone penalty is not read by the alfalfa decision/settlement path
  (`isStoneSensitiveCrop('alfalfa') === false`), while the alert advertises a bruise risk.
- **F-13 (Low):** the +2% legume credit is also applied to alfalfa-after-alfalfa.
