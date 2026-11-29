# Stage 04 — Settings, hygiene and calibration — Milking parlor

**Stage verdict: Fully functional (source-verified).** Parlor calibration seam now live.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `milking_parlor` calibration kind, 180-day interval | `calibration.ts#CALIBRATION_KINDS:45`, `#CALIBRATION_INTERVAL_DAYS:82` (`:93`) | source-verified |
| Vacuum/liner drift lowers components, raises SCC | `registry-livestock.ts` `parlorCalibrationOverdue` (`:1333`), notice `:1608-1622` | source-verified |
| Cadence persisted; withdrawal gates from treatment state | `registry-livestock.ts:1296-1332`; `saleGateForHerd` | source-verified |

## Complete trace
- **Public tool/action:** `calibrate_equipment(kind="milking_parlor")`, collect with milking frequency.
- **Registration/availability:** single entries; parlor kind live.
- **Handler:** calibration stamps `calibrationDays.milking_parlor`/liner hours; overdue adds 120 SCC (`registry-livestock.ts:1333`).
- **Engine mutation:** per-cow SCC/components and `saleBlocked` from persisted treatment state, not caller label.
- **Scheduler/Night:** cadence/mastitis at collect.
- **Persisted state/invariants:** `linerHours`/`saleBlocked` persist.
- **Observation/alert:** `CALIBRATION_STATUS` notice; withdrawal disclosures.
- **Ledger/NAV:** milk grade/component pricing from persisted state.
- **Evidence class:** source-verified; prior "no parlor calibration seam" claim does not reproduce.
