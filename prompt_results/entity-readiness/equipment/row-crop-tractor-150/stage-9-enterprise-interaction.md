# Stage 9 — Enterprise interaction — Row-crop tractor (150 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `storageCapacityAvailable` and work orders see tractor as real capacity | `scheduler/capacity.ts#capacityResourcesForState` |
| source-verified: `hire_contractor` genuine fallback | contractor capacity substitute |
| source-verified: grounded machine fails safe | `machinery.ts#machineGrounded:578`, `#machineWorkRateFactor:286` |
| source-verified: capability gate binds qualified machines | `scheduler/machine-capability.ts#machineCapabilityVerdict` |

## Full implementation trace

**Public tool/action.** Work-order tools, `hire_contractor`, `get_machinery_status`.

**Registration/availability.** Capacity derives from serviceable delivered fleet; no phantom slots.

**Handler → engine mutation.** A tractor-dependent job binds the machine or queues; a grounded machine pauses with `MACHINE_GROUNDED`, or a contractor supplies capacity.

**Scheduler/Night.** Paused orders resume when repaired/fuelled.

**Persisted state/invariants.** Bound machine, order status, contractor booking persist.

**Observation/alert.** Status/alerts disclose capacity and pause reasons.

**Ledger/NAV/settlement.** No free completion; contractor cost posts when hired.

## Conclusion

The tractor is real capacity with a safe fallback. Evidence class: **source-verified**; no dispatcher probe.
