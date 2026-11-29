# Stage 11 — Failure modes and recovery — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: breakdown → `outOfService` + `schedule_maintenance` | `machinery.ts:266`; `machinery.ts:1551` |
| source-verified: empty tank → pause + `refuel` | `entity-readiness-implementation.md:49-51`; `machinery-logistics.ts:484` |
| source-verified: overdue calibration → `SPRAYER_UNCALIBRATED` + `calibrate_equipment` | `machinery-system.ts:1058`; `machinery-logistics.ts:107` |
| source-verified: uncertified applicator / drift / bee-hazard rejection | spray certification + compliance gates |
| source-verified: grounded field / cold start / missing parts / lien-blocked sale | `machinery.ts:509,1307,810`; `lienSaleGuard` |

## Full implementation trace

**Public tool/action.** All sprayer tools plus spray work-order activation.

**Registration/availability.** Guards handler-side; codes registered (`tool-codes.ts#TOOL_RESULT_CODES`).

**Handler → engine mutation.** Each rejection returns unchanged state: no chemical, hours, cash or inventory consumed; caller labels echoed in `ignoredArgs`.

**Scheduler/Night.** Paused orders carry recovery notices (certification, calibration, repair, refuel); no harness crash.

**Persisted state/invariants.** State unchanged on rejection; invariants hold.

**Observation/alert.** Specific code + enabling tool (`refuel`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, certification, lien release).

**Ledger/NAV/settlement.** No posting on rejection.

## Conclusion

All enumerated failures are specific, non-destructive and recoverable. Evidence class: **source-verified**; no dispatcher probe.
