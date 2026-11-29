# Stage 9 — Enterprise interaction — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `storageCapacityAvailable` and work orders see the tractor as real capacity | `scheduler/capacity.ts#capacityResourcesForState`; `entity-readiness-implementation.md:36-38` |
| source-verified: `hire_contractor` is a genuine fallback | contractor capacity substitute path |
| source-verified: grounded machine fails safe, not free completion | `machinery.ts#machineGrounded:578`, `#machineWorkRateFactor:286`; `entity-readiness-implementation.md:49-51` |
| source-verified: capability gate binds only qualified machines | `scheduler/machine-capability.ts#machineCapabilityVerdict` |

## Full implementation trace

**Public tool/action.** Work-order tools, `hire_contractor`, `get_machinery_status`.

**Registration/availability.** Capacity derives from the serviceable delivered fleet (`capacityResourcesForState`); no phantom slots.

**Handler → engine mutation.** A tractor-dependent job binds the machine or queues; if grounded, the order pauses with `MACHINE_GROUNDED`, or a contractor supplies capacity.

**Scheduler/Night.** Paused orders resume when the machine is repaired/fuelled (`scheduler/carry-over.ts#autoResumeDecision` per `agent-readiness.md:15`).

**Persisted state/invariants.** Bound machine, order status, contractor booking persist.

**Observation/alert.** Status/alerts disclose capacity and pause reasons.

**Ledger/NAV/settlement.** No free completion; contractor cost posts when hired.

## Conclusion

The tractor is real capacity with a safe fallback. Evidence class: **source-verified**; no dispatcher probe.
