# Stage 9 — Enterprise interaction — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: calibration failures post to `crop_protection`; uncalibrated drift notice published | `machinery-system.ts:972,1058` |
| source-verified: `buildObservation` and work-order binding make state visible | `observe.ts#buildObservation`; scheduler capability gates |
| source-verified: `hire_contractor` genuine fallback | contractor capacity substitute |
| source-verified: blocked spray pass fails safe, no free chemical | `entity-readiness-implementation.md:41`; spray gates |

## Full implementation trace

**Public tool/action.** Spray work-order tools, `hire_contractor`, `get_observation`.

**Registration/availability.** Capacity derives from serviceable delivered fleet plus certification; no phantom applicator.

**Handler → engine mutation.** A spray pass binds machine and applicator or fails safe; calibration waste posts to crop_protection at Night.

**Scheduler/Night.** Paused orders resume when repaired/fuelled/certified; the drift notice carries an enabling tool.

**Persisted state/invariants.** Bound machine/applicator, crop_protection state, notices persist.

**Observation/alert.** Observation and status disclose spray state and drift notice.

**Ledger/NAV/settlement.** No free chemical application; contractor cost posts when hired.

## Conclusion

The sprayer is real capacity whose failures post to crop protection and fail safe. Evidence class: **source-verified**; no dispatcher probe.
