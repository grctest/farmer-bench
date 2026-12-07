# Stage 02 - Site and soil: best and worst ground

**Stage question.** Do soybean outcomes actually depend on the ground it is planted on - soil class, pH, trafficability, compaction, stones, drainage and per-field microclimate - and do a preceding soybean/alfalfa/cover mix return the documented +2% rotation quality and legume nitrogen credit to the next crop, with an apiary/spray-adjacency concern visible for a flowering spray?

**Path reality.** The whole-field agronomy path reads all of these. The zoned path (the default opening layout) applies a zone yield-potential factor but hardcodes `soilClassMultiplier: 1` and advances zone stands without soil water, pH or nutrient quality.

**Verdict: Partially functional.** The soil decision path is fully wired on the whole-field stand; on the default zoned opening the soil-class, pH and water-stress channels do not reach the growing crop.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Soil helpers and status fields are exported and `get_field_status` publishes the field soil and zone rows. |
| Reachable | Pass | source-verified | Planting reads the field soil; `FIELD_NOT_TRAFFICABLE` is a real refusal on both paths. |
| Executed | Partial | source-verified | Whole-field agronomy consumes pH, water stress, compaction, stones; zone advance passes only temperature. |
| Effective | Partial | source-verified | +2% rotation and 40 lb/ac N credit reach the whole-field path; the zone harvest never banks the N credit. |
| Observable & recoverable | Pass | source-verified | `soilTrafficabilityReason` explains a blocked field; pH/compaction/stone are in status. |
| Settled & durable | Pass | source-verified | Soil state persists and the credit is a one-time soil write at harvest. |
| Repeatable & economical | Partial | source-verified | Second-season rotation memory works on the whole-field path; the zoned path's lot id collision is stage 09/13. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| pH changes crop quality | `src/farmbench/engine/agronomy.ts:2010-2012` (`phQualityFactor(cropNutrients.soil.ph)` into `nutrientQuality`) | source-verified | Confirmed on whole-field path only |
| `phQualityFactor` itself | `src/farmbench/engine/soil.ts:737` | source-verified | Confirmed |
| Trafficability gates fieldwork | `src/farmbench/engine/soil.ts:677` (`isTrafficable`), `:464` (`soilTrafficabilityReason`) | source-verified | Confirmed |
| Whole-field planting refuses an untrafficable field unless overridden | `src/farmbench/tools/registry-work-order-planting.ts:797-807` | source-verified | Confirmed |
| Zoned planting refuses it too | `src/farmbench/tools/registry-work-order-planting.ts:1744-1754` | source-verified | Confirmed |
| Soil-class yield multiplier applies to the whole-field stand | `src/farmbench/engine/crop-completion.ts:810`, `:1039`; `src/farmbench/engine/soil-grading.ts:65`, `:83` | source-verified | Confirmed |
| Soil-class multiplier is NOT applied to zone stands | `src/farmbench/engine/crop-zones.ts:498` (`soilClassMultiplier: 1` in `plantZone`) | source-verified | Divergence |
| Compaction penalizes quality | `src/farmbench/engine/agronomy.ts:1747-1749` | source-verified | Whole-field only |
| Stone bruise dockage at harvest | `src/farmbench/engine/crop-completion-harvest.ts:692-697` | source-verified | Whole-field only |
| Per-field rain/weather variation | `src/farmbench/engine/agronomy.ts:2092-2098` (`fieldWeather(... fieldWeatherProfileForField(field))`) | source-verified | Confirmed |
| +2% rotation quality after soybean/alfalfa/cover mix | `src/farmbench/engine/crop-quality.ts:640-675` (branch at `:664-669`), consumed at `src/farmbench/engine/agronomy.ts:2031-2034` | source-verified | Confirmed (whole-field quality channel) |
| Rotation pathogen pressure compounds the factor | `src/farmbench/engine/crop-quality.ts:672`, `:1685-1712` | source-verified | Confirmed |
| 40 lb/ac legume N credit is banked in soil at soybean harvest | `src/farmbench/engine/crop-completion-harvest.ts:621-641` (catalog authority `crop.nitrogen_credit_lb_ac` at `:623`) | source-verified | Confirmed on whole-field harvest only |
| Rotation helper fallback | `src/farmbench/engine/crop-zones.ts:1262-1264` (`legumeNCreditForCrop`), table at `:174-179` | source-verified | Confirmed; only production caller is the harvest fallback |
| Consecutive soybean does not stack the N credit | `src/farmbench/engine/crop-completion-harvest.ts:622` | source-verified | Confirmed |
| Zone harvest does not bank the N credit | `src/farmbench/engine/crop-zone-commit.ts:488-512` (calls `harvestZone`), `src/farmbench/engine/crop-zones.ts:991-1216` (no nutrient settlement) | source-verified | Divergence |
| Zone cover termination only writes a history row, not soil N | `src/farmbench/engine/crop-zones.ts:806-828` (`terminateZoneCover` appends `yieldPerAcre: nitrogenCreditLbAc`) | source-verified | Divergence from [[crops]] claim "banks the catalog credit ... including on zoned fields" |
| Bloom-spray/hive risk is observable | `src/farmbench/engine/bees.ts:665-675` (`bloomSprayHiveRisk`), `src/farmbench/engine/observe-alerts.ts:2960`, `src/farmbench/tools/registry/observability.ts:760-785`, `src/farmbench/tools/work-order-label-checks.ts:226` | source-verified | Confirmed |
| Soybean needs 0.25 hives/ac | `src/farmbench/engine/bees.ts:626-647`, `:650-657` | source-verified | Confirmed |

## End-to-end trace

- **Public tools:** `plant_field` (`src/farmbench/tools/registry/field-work.ts:273`), `get_field_status` (`observability.ts:460`), `spray_field` (`field-work.ts:352`).
- **Schema / registration / availability:** all are registry entries (plant `phase: '*'`, spray `phase: 'M/A/E'`); `availableToolsForState` adds no soil prerequisite.
- **Handler:** planting reads `field.soil`, `field.soilClass`, `field.compaction`, `field.stoneLoad`; the zoned variant reads `field.soil.temperatureC` and the zone `yieldPotentialPct`.
- **Engine mutation:** whole-field stand carries `soilClassMultiplier` and `plantingFitness`; agronomy updates soil water/temperature and applies pH, waterlogging, compaction and rotation quality each tick (`agronomy.ts:1723-1767`, `:1930-2049`). Harvest banks the legume N credit (`crop-completion-harvest.ts:621-641`).
- **Scheduler / Night:** `createAgronomySystem` (`agronomy.ts:1209`) runs the per-tick field pass; `createMarketSystem` runs storage Night passes.
- **Observation:** `get_field_status` publishes soil, pH-driven advisory rows, water budget and pollination/hive risk.
- **Ledger / NAV:** the N credit is a soil write, not a ledger posting; growing-crop NAV reads stand valuation (`crop-valuation.ts:47`).
- **Invariants:** soil nutrient pools are reconciled by `nutrientMassBalance` (`soil.ts:1001-1015`) and asserted by `assertStateInvariants` (`state/invariants.ts:117`).

## Source-verified specifics

- The +2% is a real multiplier on the successor's `managementQuality`, not a notice: `refinedRotationQualityFactor` returns `factor * 1.02` and `agronomy.ts:2031` feeds it into `advanceFieldCrop`.
- The N credit is a real soil write: 40 lb/ac x 1.12085 = 44.834 kg/ha, split half nitrate/half ammonium so `nitrogenKgHa = nitrate + ammonium` stays true (`crop-completion-harvest.ts:625-640`). The committed regression `tests/unit/entity-readiness/crops-soybean.test.ts` (SB-01) asserts the 44.834 kg/ha delta and the consecutive-soybean guard.
- A soil class can only reduce the whole-field ceiling (table values are all <= 1: A+ 1.0, A 0.97, B+ 0.92, B 0.85, C 0.72).
- `get_field_status` publishes `waterStressKy`, `kyStageFallback`, `etDeficitFactor`, `etDemandMm`, `etActualMm` and `etPotentialMm` for a stand (`observability.ts:902-929`), so the soybean Ky stage is visible.

## Gaps

- **High (see SBA-01):** the default opening field is zoned, and zone stands never receive soil water, pH, nutrient or pest quality; zone harvest never banks the legume N credit. The soybean soil decision path exists but does not run on the default path.
- **Medium:** the +2% legume quality credit is not guarded against a consecutive same-crop successor, unlike the N credit which explicitly excludes consecutive soybean (`crop-completion-harvest.ts:622`). A soybean after soybean receives both the consecutive penalty and the +2% legume bonus (`crop-quality.ts:648-669`).
- **Low:** zone cover termination records the N credit as a pseudo-yield in `priorCropHistory` (`crop-zones.ts:818-825`) rather than adding N to the soil, contradicting the [[crops]] statement that the credit is banked "including on zoned fields".
