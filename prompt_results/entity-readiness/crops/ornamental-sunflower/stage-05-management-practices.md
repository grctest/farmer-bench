# Stage 5 — Management practices: best and worst

**Stage question:** Is the flower cutter crop-scoped and enforced, is the hive a real capacity input, and is blocked work recoverable?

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
| Flower cutter scope includes the crop | `src/farmbench/catalog/data/equipment.json` (`flower_cutter`, `crop_scope: ["cut_flowers","sunflower_flowers"]`) | source-verified | confirmed |
| Specialty operation mapping | `src/farmbench/engine/scheduler/index.ts` (`cut_flowers: 'flower_cutter'`) | source-verified | confirmed |
| Combine header refused for ornamentals | `src/farmbench/engine/scheduler/machine-capability.ts` ~869-907 | source-verified | confirmed |
| Hired hive is a real input | hives counted into `effectiveHiveCount` in `agronomy.ts` ~1370-1385; `pollinationFactor` | source-verified | confirmed |
| Bloom spray/hive risk is surfaced | `bees.ts#bloomSprayHiveRisk` | source-verified | confirmed |
| Spraying at bloom with hives is priced | see stage 4; risk advisory, pest quality path | source-verified | partial |
| Cut crew labour posted | `src/farmbench/tools/registry-work-order-harvest.ts` `handHarvestLabourRequirementForCrop`; `postFlowerCutLabour` | source-verified | confirmed |
| Cutting in rain is not gated | no rain check in the gate/handler | source-verified | **OS-03** |
| Blocked work recoverable | cooling gate queues with enabling tool; refusals carry codes | source-verified | confirmed |
| Untrafficable field refused with reason | `soil.ts#isTrafficable`, `#soilTrafficabilityReason` | source-verified | confirmed |

## Trace

Booking → bloom/window/cut gate → flower_cutter + operator bound → completion → cooling gate → bunch lot + labour. Bad practice (combine, early cut) is refused; rain is not.

## Gaps

- OS-03: cutting in rain is allowed and rain damage is not priced.
