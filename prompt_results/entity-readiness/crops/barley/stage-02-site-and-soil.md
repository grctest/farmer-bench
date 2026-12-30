# Stage 2 — Site and soil: best and worst ground

## Scope

Well-drained, trafficable, moderate-fertility ground free of compaction, stone
ceiling, waterlogging and Fusarium history; soil class yield multipliers,
`phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason`, compaction,
stone penalty, frost-pocket microclimate, per-field rain/hail, rotation interval
and `rotationPathogenPressure` (cereal Fusarium pressure vs legume/cover credit),
and the mulch/stubble-straw bonus.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `get_field_status` (field + soil + `explain` block), `get_zone_detail`, `get_drainage_status`, `get_land_status`. |
| Reachable | pass | Every field carries `soilClass`, `soil`, `microclimate`, `fieldHistory`, `residueKgHa` from `scenario.ts#buildStartingState`. |
| Executed | pass | `soilClassYieldMultiplier` in `crop-completion.ts` (line 835) → `yieldPotential`; `phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason` in soil/agronomy paths; `rotationPathogenPressure` in harvest/agronomy settlement; `MULCH_BONUS_CROPS` in planting establishment (`mulchBeforeTill`, crop-completion.ts ~1000). |
| Effective | pass | Soil class multiplies the stand's yield ceiling; pH drags quality; compaction/wetness block field work and GDD accrual (`crops.md#Crop development`); rotation host group `sorghum_small_grain` includes `barley`, wheat, oats, rye (`crop-quality.ts` `ROTATION_PATHOGEN_HOST_GROUPS`). |
| Observable | pass | `soilTrafficabilityReason`, `phQualityFactor`, compaction and stone state published; per-field weather via `weatherForField`/`fieldWeatherProfileForField`; `hailDamageForField`; `mulchCarryStateForField` advisory readout. |
| Settled / durable | pass | Soil state, `fieldHistory` (4-season bound), residue and mulch markers persist across year boundaries; no extra ledger post for soil tests. |
| Repeatable / economical | not probed | No fixed-seed run. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `get_field_status`, `soil_test` (lime/soil), `install_tile`, `repair_tile`, `get_drainage_status` |
| Schema | field `soilClass`, `soil.ph`, `soil.bulkDensityGcm3`, `compaction`, `soil.waterMm`, `microclimate`, `fieldHistory`, `residueKgHa` |
| Registration | `tools/registry/observability.ts`, `infrastructure.ts`; single entries |
| Availability | field exists, phase `*` |
| Handler | read for status; `soil_test` mutates lime-test stamp via `soil-grading.ts#limeStaleStatus` |
| Engine mutation | `soil.ts#updateSoilWithFlux`, `applyNutrientFlux`, `soilClassYieldMultiplier`; harvest residue via `crop-completion-harvest.ts#applyHarvestFieldChanges` |
| Scheduler / Night | agronomy tick `createAgronomySystem`; Night soil/water pass `automation.ts#runNightAutomations` |
| Persisted state | `field.soil`, `field.soilClass`, `field.fieldHistory`, `field.residueKgHa`, `field.lastMulchYearIndex`, `field.lastTillageYearIndex` |
| Observation / alerts | `fieldDecisionProjection` in `observe-alerts.ts`; compaction/pH/trafficability reasons |
| Ledger / NAV | soil/land assets carried on NAV; lime/repair posts `postLedgerEntry` |
| Evidence | `source-verified` |

## Checks and outcomes

- Best ground: high-class soil multiplier, trafficable, pH inside sufficiency
  band, low compaction, no stones, and a frost pocket / hail swath that misses
  the field. Worst: waterlogged (tile drainage), crusted, compacted, shallow or
  stony, low/high pH, frost pocket (`frostPocketOffsetForProfile`), hail swath
  (`hailSwathIntensity`/`hailDamageForField`).
- Rotation: `rotationPathogenPressure` reads `ROTATION_PATHOGEN_HOST_GROUPS`;
  barley shares `sorghum_small_grain` with wheat/oats/rye (Fusarium cereal
  pressure) and resets on non-cereal history. Legume predecessor credit exists
  via `rotationWeedPressure` (-0.05 for soybean/alfalfa/cover_mix) and cover N
  credit via `intercropping.ts` / residue fate.
- Mulch: `MULCH_BONUS_CROPS` contains `barley`; `crop-completion.ts`
  `mulchBeforeTill` awards the establishment bonus only when mulch was recorded
  before the last tillage. The advisory readout `mulchCarryStateForField`
  matches it. The bonus reaches establishment yield, not a separate soil-state
  write (documented behavior; not a defect).
- `barley` `storage_sensitive` flag feeds `grainNightShrinkLoss`
  (`STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER = 1.25`) and
  `grainGradeAfterStorageDays` (1.5× elapsed days).

## Findings

No stage-specific defects. Cross-cutting: F-07 (barley final-planting day not
in field status).
