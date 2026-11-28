# Stage 9 — Enterprise interaction — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: storage capacity gate | `engine/storage-logistics.ts#storageCapacityAvailable:481` |
| source-verified: contractor fallback for unqualified/grounded work | `engine/scheduler/index.ts:1198-1201`; `profit-opportunities.ts:311` |
| source-verified: work-order binding requires qualified machine | `engine/scheduler/machine-capability.ts` |
| source-verified: grounded machine cannot progress | `engine/machinery.ts#machineWorkRateFactor:286` |

## Full implementation trace

**Public tool/action.** Operation work-order tools, `hire_contractor`, storage/grain tools.

**Registration/availability.** Work orders bind only machines that are delivered, qualified, powered and not grounded; otherwise they queue with `hire_contractor` as the named fallback.

**Handler → engine mutation.** `transport_machine` capability is read as real capacity by the storage/handling chain; `storageCapacityAvailable` gates receiving bins. A tractor-dependent job fails closed when the machine is grounded or empty, rather than completing for free.

**Scheduler/Night.** Scheduler emits actionable alerts for breakdown/weather pauses and contractor fallback.

**Persisted state/invariants.** No work hours or inventory consumed on a rejected order.

**Observation/alert.** Alerts name `hire_contractor`, `refuel` or `repair_machine`.

**Ledger/NAV/settlement.** No phantom production from a job that never ran.

## Conclusion

Enterprise interaction is real and fails safe. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
