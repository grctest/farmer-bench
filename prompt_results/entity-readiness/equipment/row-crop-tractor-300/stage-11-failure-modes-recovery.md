# Stage 11 — Failure modes and recovery — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: breakdown → `outOfService` + `schedule_maintenance` | `machinery.ts:266`; `machinery.ts:1551` |
| source-verified: empty tank → pause + `refuel` | `entity-readiness-implementation.md:49-51`; `machinery-logistics.ts:484` |
| source-verified: grounded field → `MACHINE_GROUNDED` | `machinery.ts:509,578` |
| source-verified: cold-start / overdue calibration / missing parts | `machinery.ts:1307`; `calibration.ts:45,82`; `machinery.ts:810` |
| source-verified: lien-blocked sale / rejected configure / 21-day acquisition too late | `lienSaleGuard`; `machinery.ts#checkMachineConfigure:701`; `equipment.json:82` |

## Full implementation trace

**Public tool/action.** All tractor tools plus work-order activation.

**Registration/availability.** Guards handler-side; codes registered (`tool-codes.ts#TOOL_RESULT_CODES`).

**Handler → engine mutation.** Each rejection returns unchanged state: no hours, cash, inventory or condition consumed; caller labels echoed in `ignoredArgs`. A 21-day lead that lands late fails safe (work binds only after delivery).

**Scheduler/Night.** Paused orders carry recovery notices; no harness crash.

**Persisted state/invariants.** State unchanged on rejection; invariants hold.

**Observation/alert.** Specific code + enabling tool (`refuel`, `repair_machine`, `calibrate_equipment`, `lay_up_machine`, lien release).

**Ledger/NAV/settlement.** No posting on rejection.

## Conclusion

All enumerated failures are specific, non-destructive and recoverable. Evidence class: **source-verified**; no dispatcher probe.
