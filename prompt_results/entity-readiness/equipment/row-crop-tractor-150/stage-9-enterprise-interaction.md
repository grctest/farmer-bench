# Stage 9 — Enterprise interaction — Row-crop tractor (150 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: storage capacity gate | `engine/storage-logistics.ts#storageCapacityAvailable:481` |
| source-verified: contractor fallback | `engine/scheduler/index.ts:1198-1201`; `profit-opportunities.ts:311` |
| source-verified: grounded machine cannot progress | `engine/machinery.ts#machineWorkRateFactor:286` |

## Trace

Work orders bind only delivered, qualified, powered and ungrounded machines; otherwise they queue with `hire_contractor` named as fallback. `transport_machine` is real capacity for the grain-handling chain, and `storageCapacityAvailable` gates receiving bins. A tractor-dependent job (planting, cultivation, grain movement) fails closed when the machine is grounded or empty; no hours or inventory are consumed on rejection. Evidence class: **source-verified**; no dispatcher probe.
