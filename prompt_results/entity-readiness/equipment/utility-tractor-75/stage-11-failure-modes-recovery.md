# Stage 11 — Failure modes and recovery — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: breakdown → `outOfService` + `schedule_maintenance` | `machinery.ts#breakdownHazard:266`; `machinery.ts:1551` |
| source-verified: empty tank → pause + `refuel` | `entity-readiness-implementation.md:49-51`; `machinery-logistics.ts:484` |
| source-verified: grounded field → `MACHINE_GROUNDED`, no crash | `machinery.ts:509,578`; `entity-readiness-implementation.md:49-51` |
| source-verified: cold-start refusal, overdue calibration, missing parts | `machinery.ts:1307`; `calibration.ts:45,82`; `machinery.ts:810` |
| source-verified: lien-blocked sale, rejected configure | `lienSaleGuard`; `machinery.ts#checkMachineConfigure:701` |

## Full implementation trace

**Public tool/action.** All tractor tools plus work-order activation.

**Registration/availability.** Guards handler-side; rejection codes registered (`tool-codes.ts#TOOL_RESULT_CODES`).

**Handler → engine mutation.** Each rejection returns unchanged state: no hours, cash, inventory or condition consumed; caller labels echoed in `ignoredArgs`.

**Scheduler/Night.** Paused orders carry a recovery notice; no harness crash from rejected input.

**Persisted state/invariants.** State unchanged on rejection; invariants hold.

**Observation/alert.** Specific code + enabling tool (`refuel`, `repair_machine`, `calibrate_equipment`, `lay_up_machine`, lien release).

**Ledger/NAV/settlement.** No posting on rejection.

## Conclusion

All enumerated failures are specific, non-destructive and recoverable. Evidence class: **source-verified**; no dispatcher probe.
