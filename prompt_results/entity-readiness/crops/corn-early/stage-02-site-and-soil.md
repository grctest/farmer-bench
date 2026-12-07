# Stage 02 - Site and soil: best and worst ground

**Stage question:** Do soil class, pH, trafficability, compaction, stone, frost pocket and rotation history reach the `corn_early` decision path and the agent's read before it commits ground and seed?

**Evidence base:** source-only; no runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | `get_field_status` publishes soil texture, pH, N/P/K, compaction, stone load, trafficability reason, erosion, drainage and microclimate-derived frost data. |
| Reachable | PASS | source-verified | `plant_field` refuses an untrafficable field (or requires `trafficOverride`), and the soil read is available in every phase. |
| Executed | PASS | source-verified | Soil-class multiplier, pH factor, waterlogging, compaction, lodging and rotation factors are all applied inside the agronomy and planting paths. |
| Effective | PARTIAL | source-verified | Yield/quality respond to soil and rotation, but rotation pathogen memory does not treat `corn` and `corn_early` as one host. |
| Observable & recoverable | PASS | source-verified | `soilTrafficabilityReason` explains a block; `get_field_microclimate` exposes the frost-pocket profile; `get_field_status` exposes `frostEscapeMarginDays`/`frostRisk`. |
| Settled & durable | PASS | source-verified | Soil state persists in `FieldState` and is reconciled by `nutrientMassBalance`/invariants. |
| Repeatable & economical | NOT PROBED | - | No fixed-seed season. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| Soil pH reduces nutrient quality | `src/farmbench/engine/soil.ts:737` `phQualityFactor`; consumed at `engine/agronomy.ts:2010-2012` | source-verified | confirmed |
| Trafficability gates planting | `engine/soil.ts:677` `isTrafficable`, `:464` `soilTrafficabilityReason`; `tools/registry-work-order-planting.ts:797-807` | source-verified | confirmed |
| Soil class scales yield | `engine/soil-grading.ts:65` `SOIL_CLASS_YIELD_MULT`, `:83` `soilClassYieldMultiplier`; consumed `engine/crop-completion.ts:810` | source-verified | confirmed |
| Management-zone potential scales yield | `engine/soil.ts:1562-1581` `managementZoneYieldFactor`; `engine/crop-completion.ts:1044` | source-verified | confirmed |
| Waterlogging and compaction drag physical quality | `engine/agronomy.ts:1732-1771` | source-verified | confirmed |
| Stone load docks root crops; corn is not in the stone-sensitive set | `engine/soil-grading.ts` `isStoneSensitiveCrop`; `engine/crop-completion-harvest.ts:692-697` | source-verified | confirmed (corn carries no stone dock) |
| Continuous corn penalty counts both `corn` and `corn_early` | `engine/yield.ts:46-59` `consecutiveCornSeasons`, `:62-68` `continuousCornFactorForHistory`, `:75-86` `harvestedYield`; consumed `engine/crop-completion-harvest.ts:603-608` | source-verified | confirmed |
| Rotation interval for `corn_early` is 1 | `engine/crop-quality.ts:1643-1659`; `tools/registry-work-order-planting.ts:320-331` | source-verified | confirmed |
| Rotation quality is computed for the stand | `engine/crop-quality.ts:640` `refinedRotationQualityFactor`; consumed `engine/agronomy.ts:2031-2034` | source-verified | confirmed |
| Rotation host group does **not** unify `corn` and `corn_early` | `engine/crop-quality.ts:1612-1640`, `:1693-1697` | source-verified | gap (F-12): a prior corn season gives no rotation-quality pressure to corn_early |
| Continuous-corn history penalty is bounded 5/10/15% | `engine/yield.ts:326-355` | source-verified | confirmed |
| Prior unharvested stand carries a fitness penalty | `engine/field-history.ts#unharvestedCarryoverFitnessFactor`; `engine/crop-completion.ts:818-825` | source-verified | confirmed |
| Legume predecessor banks N in soil at soybean harvest | `engine/crop-completion-harvest.ts:616-641`; `engine/crop-zones.ts#legumeNCreditForCrop` | source-verified | confirmed; corn_early reads it through soil N |
| Mulch-before-till bonus applies to `corn_early` | `engine/timing-curves.ts:1141-1150`; consumed `engine/crop-completion.ts:966-1000` | source-verified | confirmed (at planting, not harvest) |
| Frost-pocket offset reaches the field read | `engine/weather.ts#frostPocketOffsetForProfile`; `tools/registry/observability.ts:851-868`; `get_field_microclimate` at `observability.ts:2337-2404` | source-verified | confirmed |
| Elevation itself is not a field attribute | `engine/state/field-state.ts` has no elevation field; only microclimate frost offset | source-verified | partial: frost pocket is proxied, elevation is not modelled |

## End-to-end trace

1. **Public tool.** `get_field_status` (order 1.5) and `get_field_microclimate` (order 1.9) in `src/farmbench/tools/registry/observability.ts`; `plant_field` (order 11) in `field-work.ts`.
2. **Schema / availability.** All are phase `*`/`M/A/E` and provider-visible via `TOOL_REGISTRY`; the field read is not gated by enterprise.
3. **Handler.** `get_field_status` projects `field.soil`, `trafficabilityReason`, `stoneLoad`, `compaction`, `drainage`, `weedRisk`, `waterBudget`, `frostEscapeMarginDays`. `plant_field` runs the carryover wait, then `createPlantingWorkOrder`.
4. **Engine mutation.** `createAgronomySystem` (`engine/agronomy.ts:1209-2215`) settles soil water/temperature/nutrients per tick, applies `managementZoneYieldFactor`, `waterloggingStressFactor`, `lodgingStressFactor`, `soilMemoryYieldFactor`, `refinedRotationQualityFactor` and `zonedRotationPenaltyFactor` into the daily quality product. Planting sets `soilClassMultiplier` and `plantingFitness` (`crop-completion.ts:810`, `:826-833`).
5. **Scheduler / Night.** The agronomy system runs each phase tick; Night closes the quality day and settles erosion/runoff. Rotation history is appended at harvest (`field-history.ts#withFieldHistoryOncePerCropYear`).
6. **Observation.** Field status exposes the inputs above; microclimate tool exposes the frost offset; work-window tool exposes trafficability.
7. **Ledger / NAV.** Erosion and nutrient losses debit soil pools; soil N/P/K and compaction are NAV buckets (`engine/scoring.ts#environmentalQualityBreakdown`).
8. **Invariants.** `assertStateInvariants` bounds soil, work-order and history structures; drainage bounds checked by `assertDrainageState`.

## Source-verified specifics

- Best ground: well-drained (`drainedWaterloggingFactor` improves on `waterloggingStressFactor`), trafficable, high management-zone potential, near-neutral pH, low stone, low compaction. Worst: saturated/ponded (drown-out kill at `DROWN_WFPS = 0.75` or 10 mm ponding, `engine/agronomy.ts:252-253`, `:1857-1865`), compacted, highly acidic, frost-pocket.
- The continuous-corn ceiling penalty is real and shared across the two corn ids, so a preceding full-season corn does penalise `corn_early` on yield even though the rotation-quality host group does not.
- Frost pocket: the projection shifts the frost day by `-frostPocketOffsetC` days (`engine/phenology.ts:82-88`); `get_field_status` reports the resulting margin and risk. Elevation is not a modelled field attribute.

## Gaps

- **F-12 (Low).** `ROTATION_PATHOGEN_HOST_GROUPS` has no corn entry, so `corn -> corn_early` (and the reverse) is invisible to `refinedRotationQualityFactor`/`diseaseIntervalInoculum`; only the continuous-corn yield penalty catches it.
- Weather/soil trafficability does not gate GDD accrual (see stage 07, F-08), so a waterlogged field can still accumulate thermal time before drowning.
- "Worst ground" pH sufficiency is exposed for the field but there is no per-field `corn_early`-specific advisory tying pH to its 150 lb N programme.
