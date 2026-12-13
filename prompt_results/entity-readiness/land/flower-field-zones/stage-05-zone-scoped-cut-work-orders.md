# Stage 5 - Zone-scoped cut work orders

**Stage question:** Do fan-out, zone scope and specialty binding produce per-zone cut orders with a qualified cutter/crew, refuse a zone not at bloom or past its window, and leave queued cuts with an actionable activation path?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Harvest fan-out plans per-zone orders | `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` (276-...) | source-verified | confirmed |
| `harvest` and `cut_flowers` are admitted operations | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (70-100) | source-verified | confirmed |
| `cut_flowers` binds the `flower_cutter` specialty | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` (250-271) | source-verified | confirmed |
| Booking refuses a flower stand that is not flowering, in-window or with cuts remaining | `src/farmbench/tools/registry-work-order-harvest.ts` (279-300); `src/farmbench/engine/phenology.ts#flowerStandHarvestReady` (330-350) | source-verified | confirmed |
| Hand-cut flower labour requirements are published and bound | `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` (176-210); `registry-work-order-harvest.ts` (579); `crop-completion.ts` (1588); `crop-zone-commit.ts` (711) | source-verified | confirmed |
| A queued cut carries a status and enabling path rather than silently completing | `src/farmbench/engine/scheduler/work-orders.ts` (`WorkOrderStatus`, `enablingTool` on queue), `src/farmbench/engine/scheduler/carry-over.ts` | source-verified | confirmed |
| Non-final zone cut keeps the stand active for the next cut | `src/farmbench/engine/crop-zones.ts#harvestZone` (1449-1486) | source-verified | confirmed |
| Cut labour posts per field:zone key so two zones cannot dedupe into one posting | `src/farmbench/engine/crop-zone-commit.ts#postFlowerCutLabour` (695-745); `src/farmbench/engine/labor.ts#postFlowerCutLabour` | source-verified | confirmed |

## Trace

`harvest_field{fieldId, zones:[Z-01..]}` → fan-out per zone → booking gate (bloom/window/cuts) → order with zone scope → activation binds cutter/crew → coverage complete → `applyZoneDECommit` → `harvestZone` → lot + cut counter → cut labour ledger per zone.

## Gaps

- None source-verified. The legacy F-08 caveat ("no flower-cut work order/crew binding") is resolved: the operation, specialty and labour seams exist.
