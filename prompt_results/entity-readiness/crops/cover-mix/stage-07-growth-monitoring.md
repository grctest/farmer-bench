# Stage 7 — Growth and monitoring

**Stage question:** Do the stand helpers advance a cover-mix stand through interseeded → emergence → biomass → dormancy → regrowth → terminated, and does field status publish population, stage, biomass, N-credit potential and the next enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Stand creation with base/upper/target | `src/farmbench/engine/phenology.ts#createCropStand` | source-verified | confirmed |
| Daily GDD and stage ladder | `src/farmbench/engine/phenology.ts#gddForDay`, `#stageForGdd`, `#stageForStandGdd` | source-verified | confirmed |
| Effective GDD and solar modifier | `src/farmbench/engine/phenology.ts#effectiveGddForDay`, `#solarGddModifier` | source-verified | confirmed |
| Climate advance with photoperiod | `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` | source-verified | confirmed |
| Cover stages: interseeded / emergence / vegetative / dormancy / regrowth / terminated | `src/farmbench/engine/phenology.ts#CoverMixStage`, `#coverMixStageForStand` | source-verified | confirmed |
| 750 °C-days is the maturity target | `cover_mix.json` `gdd.to_maturity_c_days`; stand `gddTarget` | source-verified | confirmed |
| Full biomass 6,178 kg/ha at full GDD | `src/farmbench/engine/phenology.ts#COVER_MIX_FULL_BIOMASS_KG_HA`, `#coverMixBiomassKgHa` | source-verified | confirmed |
| Agronomy writes standing biomass into `forageKgHa` | `src/farmbench/engine/agronomy.ts` ~2013-2018 | source-verified | confirmed |
| Field status publishes biomass, N potential, stage, window, next tool | `src/farmbench/tools/registry/observability.ts` ~1123-1168 | source-verified | confirmed |
| Population is published per species? | stand population is a single figure; species split is only in the catalog seed rows | source-verified | **partial** |
| Interseed seam biomass does not advance | `src/farmbench/engine/intercropping.ts#plantIntercrop` sets a static `forageKgHa`; no daily growth caller for intercrop forage | source-verified | **defect (CM-05)** |
| Termination deadline displayed but not enforced | `terminate` tool has no window gate (`src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder`) | source-verified | **CM-10 (Low)** |

## Trace

Plant → stand with 750 GDD target → nightly agronomy advances GDD (trafficability and thermal gate), stages overlay dormancy/regrowth by calendar day, `coverMixBiomassKgHa` derives biomass from `gddAccrued / gddTarget × fitness` → `get_field_status` shows `coverMix` with biomass, N potential (`38 × fraction`), service credit, stage, window and `nextTool: 'terminate_crop'`.

## Gaps

- The interseed (`plant_intercrop`) path bypasses the growth model entirely (CM-05).
- Population is published as a single stand figure, not the three species populations; `targetPlantsPerAcre` carries the blend total. Minor observation gap, Low.
- No runtime probe.
