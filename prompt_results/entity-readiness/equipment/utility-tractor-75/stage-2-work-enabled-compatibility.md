# Stage 2 — Work enabled and compatibility — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `transport_machine` capability; T1/75 hp ceiling | `equipment.json:22`; `machinery.ts#checkMachineConfigure:701` |
| source-verified: attach 0.5 h / header 1 h at 8 kph switch travel | `registry-work-order-activation.ts:1468`; `machinery.ts#travelSpeedKphFor:663` |
| source-verified: implement binding via capability + `required_power_hp` | `scheduler/machine-capability.ts#machineCapabilityVerdict`; `entity-readiness-implementation.md:41` |
| source-verified: field-plan speed from implement/header catalog, 6 kph fallback | `registry-work-orders.ts:277,734-747` |
| source-verified: grounded/undelivered units cannot bind | `machinery.ts#machineGrounded:578`; `entity-readiness-implementation.md:49-51` |

## Full implementation trace

**Public tool/action.** `configure_machine` (`machinery-configure.ts:31`), work-order create/activate tools.

**Registration/availability.** Config tool requires catalog-applicable kind; work orders require a bound qualified machine or queue with an actionable activation path.

**Handler → engine mutation.** `checkMachineConfigure` enforces power tier/mount; `createOperationWorkOrder` derives field capacity from the bound implement's catalog row (echoing caller geometry in `ignoredArgs`); activation binds a serviceable delivered machine (`machineCapabilityVerdict`).

**Scheduler/Night.** Bound orders progress only with a live, fuelled, non-grounded machine; paused orders emit `MACHINE_GROUNDED`/refuel notices.

**Persisted state/invariants.** Attachment/header stamp, bound machine id, work-order status persist.

**Observation/alert.** `get_machinery_status` + work-order status disclose binding and mismatch codes.

**Ledger/NAV/settlement.** Completed work orders settle into crop/haul state, not a notice.

## Conclusion

Compatibility gates bind only qualified machines and drive persisted outcomes. F-EQ-03 (Low) documents the power-unit-speed vs implement-speed split. Evidence class: **source-verified**; no dispatcher probe.
