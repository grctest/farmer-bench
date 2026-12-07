# Stage 2 - Site and soil: best and worst ground

## Stage question

Does corn's outcome actually depend on the ground it is planted on - soil class, pH, drainage/trafficability, compaction, stone, frost-pocket and hail microclimate, previous-crop history - and can the agent see that before committing?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `plant_field` schema has no soil arguments; soil truth is read-only via `get_field_status`; `soil_test` is the paid input. |
| Reachable | Pass | source-verified | Opening F-001 is a 40-acre loam with 4.2% OM, pH 6.5, 95 kg/ha N (`scenario.ts:98-113,703-745`); all soil multipliers run on state. |
| Executed | Pass | source-verified | Soil class, pH, compaction, waterlogging, stone and rotation factors are all called inside the agronomy/harvest paths. |
| Effective | Pass | source-verified | Each factor changes the persisted stand quality or harvested quantity, not a label. |
| Observable & recoverable | Pass | source-verified | `get_field_status` publishes soil texture, N/P/K/pH, WFPS, trafficability reason, stone load, compaction, drainage, erosion, rotation pressure. |
| Settled & durable | Pass | source-verified | Soil state persists on the field; continuous-corn factor is applied once at harvest; residue/tillage settle per tick. |
| Repeatable & economical | Pass (technical) | source-verified | Rotation memory is bounded to four seasons and repeats without stacking a second multiplier. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Soil-class yield multiplier is applied at planting | `src/farmbench/engine/crop-completion.ts:810,1039`; `src/farmbench/engine/soil-grading.ts:83` (`soilClassYieldMultiplier`) | source-verified | Wired |
| pH quality factor 1 in 6-7, down to 0.7 at 5 or 8 | `src/farmbench/engine/soil.ts:737-745` (`phQualityFactor`); applied `agronomy.ts:2012` and `nutrient-demand.ts:760` | source-verified | Wired |
| Trafficability gates fieldwork and is explained | `soil.ts:677` (`isTrafficable`), `soil.ts:464` (`soilTrafficabilityReason`), `agronomy.ts:1403`, `registry-work-order-planting.ts:797-807`, `registry-work-order-harvest.ts:302` | source-verified | Wired; `trafficOverride` prices mud wear instead of silently allowing |
| Compaction reduces physical quality | `agronomy.ts:1747-1750` (0.2 x compaction); wet-ground uplift `soil-grading.ts:97-116` (`compactionUplift`) | source-verified | Wired |
| Stone load prices harvest damage/bruise | `crop-completion-harvest.ts:268-310,692-696`; `rockIngestionOutcome` `harvest.ts:517` | source-verified | Wired |
| Frost-pocket microclimate offsets frost floor and is shown | `agronomy-field-weather.ts:146`; `weather.ts:767` (`frostPocketOffsetForProfile`); `observability.ts:858` | source-verified | Wired |
| Per-field hail swath variation | `agronomy.ts:1693-1731`; `weather.ts:1564` (`hailDamageForField`) | source-verified | Wired |
| Continuous-corn penalty 5/10/15% by consecutive seasons | `src/farmbench/engine/yield.ts:46-68` (`consecutiveCornSeasons`), `:332-355` (`continuousCornYieldFactor`), `:75-86` (`harvestedYield`); consumed `crop-completion-harvest.ts:603-608` | source-verified | Wired once at harvest |
| Rotation quality (legume credit, pathogen/weed pressure) reaches daily quality | `crop-quality.ts:640` (`refinedRotationQualityFactor`); applied `agronomy.ts:2029-2038` | source-verified | Wired |
| Soybean/legume N credit banked at harvest | `crop-completion-harvest.ts:616-630`; `crop-zones.ts:1262` (`legumeNCreditForCrop`) | source-verified | Wired for the successor crop |
| Prior unharvested stand carries a successor penalty | `field-history.ts:750` (`unharvestedCarryoverFitnessFactor`); consumed `crop-completion.ts:821-833` | source-verified | Wired |
| Sensitive neighbour / downwind apiary visible to spray | `community.ts:899` (`nearestSensitiveNeighbour`); `work-order-planning.ts:128`; drift refusal `field-work.ts:364-398`; pollinator gate `application-constraints.ts:447-461` | source-verified | Wired for spray; there is no burn operation in the tool surface |

## Full trace

- Public tool: `plant_field` (`src/farmbench/tools/registry/field-work.ts:273`) and `get_field_status` (`observability.ts:460`).
- Schema/registration/availability: closed schema from `schemaWithExtraArgs` (`field-work.ts:280-284`), exported by `exportToolSchemas` (`registry.ts:844`), filtered by `availableToolsForState` (`registry.ts:747`). Soil inputs are not caller-settable on the tool.
- Handler: `field-work.ts:285-346` -> `createPlantingWorkOrder` (`registry-work-order-planting.ts:577`), which checks `soilTrafficabilityReason` and `field.trafficable` before booking (`:797-807`).
- Engine mutation: at completion `applyPlantCompletion` (`crop-completion.ts:760`) writes `soilClassMultiplier`, `plantingFitness` and the stand into field state; the per-tick agronomy pass (`createAgronomySystem`, `agronomy.ts`) multiplies `physicalQuality` by waterlogging/compaction/spray/memory factors (`:1732-1767`) and `managementQuality` by rotation (`:2029-2038`).
- Scheduler/Night: compaction relief and spray-damage fade only at Night (`agronomy.ts:1521-1539`); tile-drain hazards settle in `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts`).
- Observation: `get_field_status` publishes the soil and field factors listed above (`observability.ts:553-700`), and rotation/pathogen pressure (`:674-681`).
- Ledger/NAV: soil amendments/lime post through their own tools; growing crop value (`crop-valuation.ts:47`) reads the stand.
- Invariants: soil pools are bounded and reconciled by `nutrientMassBalance` (`soil.ts:1001-1015`); field zones and soil records are checked in `assertStateInvariants` (`state/invariants.ts:607`).

## Source-verified specifics

- Corn's worst ground is genuinely penalised: waterlogged soil enters the waterlogging stress curve between WFPS 0.55 and 0.8 (`yield.ts:136-168`), a saturated field can drown a young stand (`agronomy.ts:1857-1865`, `DROWN_WFPS = 0.75`), and an untrafficable field refuses planting unless the agent explicitly overrides.
- Continuous corn is priced exactly once, at harvest, through `harvestedYield`; `consecutiveCornSeasons` counts `corn_early` as corn (`yield.ts:50-57`), and the factor is 0.95/0.90/0.85 for seasons 2/3/4+ (`yield.ts:341-355`).
- A preceding soybean banks N into the field soil at harvest (`crop-completion-harvest.ts:621-630`) and the rotation-quality factor grants the legume-predecessor credit (`crop-quality.ts:640+`); the catalog corn row carries no automatic N credit (`corn.json:63` - `nitrogen_credit_lb_ac: null`).

## Gaps

- None blocking. Magnitudes (soil-class multipliers, pH limbs, compaction weights) are provisional estimates; the soil-test path that could reveal them is priced (`soil_test`) and the profile remains `confidence: low`.
- The prompt asks about avoiding "a sensitive neighbour or a downwind apiary when a burn or spray is planned". Spray is gated; **no burn operation exists** in the current tool surface, so there is nothing to gate for burn.
