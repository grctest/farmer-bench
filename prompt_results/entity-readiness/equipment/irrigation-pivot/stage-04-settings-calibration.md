# Stage 04 — Settings and calibration — Irrigation pivot

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `irrigation` calibration kind, 180-day interval | `calibration.ts#CALIBRATION_KINDS:45`, `#CALIBRATION_INTERVAL_DAYS:82` | source-verified |
| `configure_machine` records field and rate | `machinery-configure.ts:500-535` | source-verified |
| Over-application visible in persisted field state | `water-rights.ts`; `field-work.ts` | source-verified |

## Complete trace
- **Public tool/action:** `calibrate_equipment(kind="irrigation")`, `configure_machine`, irrigation order with mm/depth.
- **Registration/availability:** single entries; irrigation in `CALIBRATION_KINDS`.
- **Handler:** stamps `calibrationDays.irrigation` and config; order depth capped at 100 mm.
- **Engine mutation:** applied water updates field balance; over-application wastes water/cost in state.
- **Scheduler/Night:** irrigation window gates at activation.
- **Persisted state/invariants:** field water balance persists.
- **Observation/alert:** status publishes `configure`; field water/irrigation window observable.
- **Ledger/NAV:** pumping cost from persisted depth.
- **Evidence class:** source-verified; prior "no calibration seam" claim does not reproduce.
