# Stage 2 — Work enabled and compatibility — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `spray` + `transport_machine` capabilities | `equipment.json:188` |
| source-verified: spray work requires applicator + WPS-handler certification before binding | scheduler/capability gates; `entity-readiness-implementation.md:41` |
| source-verified: `checkMachineConfigure` binds only spray-capable work | `machinery.ts#checkMachineConfigure:701` |
| source-verified: label/PHI/REI/bee-hazard conditions consumed in settlement | compliance-trade spray gates |
| source-verified: spray pass changes `crop_protection`, no qualified applicator → actionable queue | `entity-readiness-implementation.md:41` |

## Full implementation trace

**Public tool/action.** Spray work-order tools, `configure_machine` (`machinery-configure.ts:31`).

**Registration/availability.** Work orders bind a qualified applicator and spray-capable machine or queue with an actionable path; certification is a capacity gate.

**Handler → engine mutation.** `checkMachineConfigure` binds spray-capable work; the spray pass changes crop-protection state and consumes label/PHI/REI/bee conditions rather than ignoring them.

**Scheduler/Night.** An unqualified applicator queues the order; calibration consequences post at Night (`machinery-system.ts:972`).

**Persisted state/invariants.** Bound machine/applicator, crop_protection state, order status persist.

**Observation/alert.** Status and work-order codes disclose certification/queue reasons.

**Ledger/NAV/settlement.** Spray settlement consumes persisted chemical/protection state, not a notice.

## Conclusion

Spray work is bound to certified capacity and changes real crop-protection state. Evidence class: **source-verified**; no dispatcher probe.
