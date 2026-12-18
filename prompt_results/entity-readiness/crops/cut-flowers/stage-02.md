# Stage 2 — Site and soil: best and worst ground

**Result: fully functional.** Gates E/R/X/F/O/S/P pass.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `get_field_status` (`tools/registry/observability.ts#498`), `get_soil_report` (observe), `scout_field`, `spray_field`, `manage_irrigation`/`irrigate_field`. |
| Exposed / schema | All registered once; read tools phase `*`; mutation tools gated by phase capacity and field state; caller pH/trafficability labels are not accepted as truth. |
| Reachable | `createAgronomySystem` walks every field carrying a stand, deriving soil class, pH, water and trafficability from `state.fields[].soil`. The agent reads the same projections before committing. |
| Handler / engine | Soil truth: `soil.ts#createSoil/#updateSoilWithFlux`, `#waterStress`, `#nutrientSufficiency`, `#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason`, `#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`. Grading: `soil-grading.ts#soilClassYieldMultiplier/#SOIL_CLASS_YIELD_MULT`, `#compactionUplift`, `#stoneDamageProbability`, `#soilGradingQualityFactor`, `#limeStaleStatus`. Rotation memory: `crop-quality.ts#rotationPathogenPressure` with `ROTATION_PATHOGEN_HOST_GROUPS.cut_flowers='sclerotinia'`. |
| Engine mutation | `applyPlantCompletion` folds `soilClassMultiplier`, `plantingFitness`, `seedbedFactor`, compaction/stone into `yieldPotentialPerAcre` and the persisted stand; `applyFieldOperationCompletion` settles pH, compaction and residue. |
| Scheduler / Night | `advanceWeedSeedbank`, `decayHerbicideCarryover`, denitrification, lime staleness and grid quality settle in the per-tick agronomy pass (`agronomy.ts#createAgronomySystem`, `spatial/grid-tick.ts#gridTickEnabled`). |
| Persisted state / invariants | Field soil, `compaction`, `stone`, `ph`, `managementZones`, `cropStand.soilClassMultiplier`; `assertStateInvariants` validates soil and stand bounds. |
| Observation / alert | `get_field_status` publishes soil class, pH sufficiency, compaction, trafficability reason, stress and `soilGradingQualityFactor`-derived explain; `observe-alerts.ts#fieldDecisionProjection` projects field decisions with enabling tools. A sensitive neighbour is disclosed by `community.ts#nearestSensitiveNeighbour` via spray legal context. |
| Ledger / NAV | Lime/soil amendments post through `soil-grading`/`crop-operations` ledger entries; NAV reads conditioned structures/fields through `scoring.ts#computeNav`. |
| Evidence | **source-verified**. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Soil class / pH / compaction / stone multipliers are read by crop decisions | `soil-grading.ts#soilClassYieldMultiplier/#compactionUplift/#stoneDamageProbability/#soilGradingQualityFactor`; `crop-completion.ts#applyPlantCompletion` | source-verified |
| Trafficability gates fieldwork and is explained | `soil.ts#isTrafficable/#soilTrafficabilityReason`; `registry-work-order-harvest.ts#298-300` (`FIELD_NOT_TRAFFICABLE`) | source-verified |
| Wet/frozen ground and stone penalties change persisted stand | `applyPlantCompletion` (`soilClassMultiplier`, `seedbedFactor`, `plowPenaltyFactor`) | source-verified |
| Preceding susceptible crop changes pathogen pressure | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS.cut_flowers='sclerotinia'`, `#rotationPathogenPressure` (live at `crop-quality.ts#675`, `perennial-blocks.ts#826`) | source-verified |
| Sensitive neighbour visible before a spray | `tools/work-order-planning.ts#sprayLegalContextWithBuffer`, `community.ts#nearestSensitiveNeighbour`, `field-work-resistance.ts#sprayResistanceDecision` | source-verified |
| Drainage / trafficability recovery | `tile-drainage.ts#drainedWaterloggingFactor/#drainageTrafficabilityGain`, `land-water.md#Drainage` | source-verified |

**Interval-row caveat** — the rotation *interval* for `cut_flowers` is missing from
`crop-quality.ts#ROTATION_INTERVAL_YEARS`, so a tight flower–flower rotation gets the
`?? 1` default; the *host-group* pathogen pressure is still live. Tracked as CF-A6 (Low)
in stage 6 / findings.
