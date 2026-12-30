# Stage 02 — Site and soil: best and worst ground

## Scope checked

Soil-class yield multiplier, `phQualityFactor`, `isTrafficable`,
`soilTrafficabilityReason`, compaction/stone penalties, per-field weather variation,
`MULCH_BONUS_CROPS`, rotation pathogen/quality effects, stubble handling and the
4.4 °C base temperature on cooler sites.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| Soil-class multiplier | `plant_field` | planting phases | `soilClassYieldMultiplier(field.soilClass)` | `cropStand.soilClassMultiplier` | `get_field_status` yield limiters | `engine/soil-grading.ts#soilClassYieldMultiplier` | source-verified | Pass |
| pH sufficiency | fertilise/lime + yield | field work | `phQualityFactor` in soil quality path | `soil.ph` | field status | `engine/soil.ts#phQualityFactor` | source-verified | Pass |
| Trafficability | `plant_field`, `harvest_field`, `spray_field` | work-order validation | `soilTrafficabilityReason` blocks frozen/saturated work; `isTrafficable` derives | `field.soil` temperature/saturation | `soilTrafficabilityReason` returned in refusal | `engine/soil.ts#isTrafficable`, `soilTrafficabilityReason`, `registry-work-order-planting.ts:921` | source-verified | Pass |
| Compaction/stone | planting/harvest | field state | `compactionYieldFactor`, stone penalty inputs | `field.compaction`, stone state | `get_field_status` | `engine/soil-grading.ts#compactionYieldFactor` | source-verified | Pass |
| Mulch/no-till credit | `plant_field` settlement | planting | `MULCH_BONUS_CROPS.has(crop.id)` on mulch-before-till | `field.establishmentBonusPct` | harvest/plant data | `engine/timing-curves.ts#MULCH_BONUS_CROPS`, `crop-completion.ts:1000` | source-verified | Pass — `oats` included |
| Rotation pathogen/quality | planting/harvest | planting | `rotationPathogenPressure`, `refinedRotationQualityFactor`, `rotationAcceptance` | `field.fieldHistory` | field history / guide | `engine/crop-quality.ts#rotationPathogenPressure`, `refinedRotationQualityFactor` | source-verified | Pass — oats shares `sorghum_small_grain` and earns the +2% legume credit |
| Stubble flag | harvest | `straw_yielding` | `crop.flags.includes('straw_yielding')` mints straw lot and removes residue | `straw-bedding` lot, field residue | `manage_harvest` straw fate | `crop-completion-harvest.ts:1715` | source-verified | Pass |
| Cool-site GDD base | stand + field status | `get_field_status` | `gddForDay` uses stand `baseTempC = 4.4` | `cropStand.baseTempC` | GDD/stage readout | `engine/phenology.ts#gddForDay` | source-verified | Pass |

## End-to-end trace

1. **Exposed** — soil quality gates are not separate tools; they are read inside the
   planting/harvest work-order validation and published by `get_field_status`.
2. **Reachable** — an agent can read soil texture/class, pH, saturation, compaction and
   stone state from field status before committing seed; `lime_field` and `fertilise_field`
   correct pH and nutrients.
3. **Executed** — `plant_field` rejects frozen/saturated fields via
   `soilTrafficabilityReason`; a `till` order on a no-till field is refused
   (`crop-operations.ts` `applyFieldOperationCompletion`), and mulch order is checked
   from persisted `lastMulch*`/`lastTillage*` ordinals.
4. **Effective** — soil-class multiplier feeds `yieldPotential`; compaction, pH and
   rotation factors flow into the stand's `plantingFitness` / realized yield. The
   4.4 °C base is used by the daily GDD accumulation on cooler sites.
5. **Observable** — `get_field_status` publishes soil class, pH, trafficability,
   compaction, weed/rotation reads, and the stand's yield limiters via
   `observe-views.ts#harvestExplainView`.
6. **Settled/durable** — soil state and `fieldHistory` are persisted; rotation
   penalties and residue/stubble are re-read at the next season.
7. **Repeatable** — the rotation host group and interval (oats 1 year) are durable
   across the year boundary.

## Assessment

Source-verified pass. The 4.4 °C base is functionally used (not display-only), the
mulch bonus includes oats, and rotation memory is live. No new source defect found.
