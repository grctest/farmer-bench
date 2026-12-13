# Stage 5 — Management practices: best and worst

**Stage question:** Does a real cut need a flower-scoped cutter and crew, do interventions change persisted state, and is blocked work recoverable?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Flower cutter is a catalog machine scoped to flowers | `src/farmbench/catalog/data/equipment.json` (`flower_cutter`, `capabilities: ["harvest","cut_flowers"]`, `crop_scope: ["cut_flowers","sunflower_flowers"]`) | source-verified | confirmed |
| SPECIALTY_FOR_OPERATION maps cut_flowers to flower_cutter | `src/farmbench/engine/scheduler/index.ts` (`cut_flowers: 'flower_cutter'`) | source-verified | confirmed |
| Combine header cannot harvest flowers | `src/farmbench/engine/scheduler/machine-capability.ts` ~869-907 (`flowerHarvestHeaderAllowed`, `reason: 'grain combine header cannot harvest ornamental flowers'`) | source-verified | confirmed |
| Cutting crew labour is posted per cut | `src/farmbench/engine/crop-completion.ts` `postFlowerCutLabour`, `flowerCutHoursForAcres`, `flowerCutHoursValueFactor` | source-verified | confirmed |
| Cut hours affect lot value | `applyFlowerHarvestCompletion` (`bookedHoursFactor` into `valueCentsPerUnit`) | source-verified | confirmed |
| Cutting in rain is not gated | no rain check in `flowerHarvestReady` or `applyFlowerHarvestCompletion` | source-verified | **CF-03 (Medium)** |
| Cutting before `flowering` is refused | `flowerHarvestReady` | source-verified | confirmed |
| Blocked work is recoverable | cooling gate queues the order with the stand intact and an enabling tool | source-verified | confirmed |
| Planting into an untrafficable field is refused with a reason | `soil.ts#isTrafficable`; planting tool gate | source-verified | confirmed |
| Zoned flower harvest shares the cut gate | `src/farmbench/engine/crop-zones.ts#flowerZoneHarvestReady` (~905-916) | source-verified | confirmed |

## Trace

Booking (`harvest_field`) → readiness gate → scheduler binds `flower_cutter` + operator → completion → cooling gate → bunch lot + labour posting → stand reset or final clear. Best practice (right stage, right machine, crew) is enforced; worst practice (combine, early cut) is refused. Rain is the one unmodelled bad condition.

## Gaps

- CF-03: no rain gate on cutting and no rain damage in the grade (Medium).
