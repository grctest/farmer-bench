# Stage 2 — Work enabled and compatibility — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `transport_machine`; T3 power ceiling | `equipment.json:70`; `machinery.ts#checkMachineConfigure:701` |
| source-verified: under/mismatched implement refused | `scheduler/machine-capability.ts#machineCapabilityVerdict` |
| source-verified: attach 0.5 h / header 1 h at 8 kph switch travel | `machinery.ts#travelSpeedKphFor:663`; `machinery-configure.ts:241`; `registry-work-order-activation.ts:1468` |
| source-verified: field plans from implement/header catalog, 6 kph fallback | `registry-work-orders.ts:277,734-747` |
| source-verified: grounded/undelivered units cannot bind | `machinery.ts#machineGrounded:578`; `entity-readiness-implementation.md:49-51` |

## Full implementation trace

**Public tool/action.** `configure_machine` (`machinery-configure.ts:31`), work-order create/activate.

**Registration/availability.** Config validates tier/mount/required power; work orders bind a qualified delivered machine or queue.

**Handler → engine mutation.** `checkMachineConfigure` enforces the T3 ceiling; `createOperationWorkOrder` derives capacity from implement catalog row (caller geometry echoed in `ignoredArgs`); activation binds a serviceable delivered machine.

**Scheduler/Night.** Bound orders progress only with a delivered, fuelled, non-grounded machine; grounded units pause.

**Persisted state/invariants.** Attachment/header stamp, bound id, order status persist.

**Observation/alert.** Status and work-order codes disclose binding/mismatch.

**Ledger/NAV/settlement.** Completed orders settle into crop/haul state, not a notice.

## Conclusion

T3 compatibility gates bind only qualified machines and drive persisted outcomes. F-EQ-03 (Low) documents the speed split. Evidence class: **source-verified**; no dispatcher probe.
