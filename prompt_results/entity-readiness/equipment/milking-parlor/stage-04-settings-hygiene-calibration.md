# Stage 4 - Settings, hygiene and calibration

**Verdict: Fully functional** (source-verified; one Low observability note).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| `milking_parlor` calibration kind, 180-day interval, 1.5 worker-hours | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` (`milking_parlor: 180`), `#CALIBRATION_WORKER_HOURS` | source-verified |
| Overdue calibration raises SCC and lowers components | `src/farmbench/tools/livestock/registry-livestock.ts` (`sccApplied = herd.scc + 120` when overdue; pricing debit) | source-verified |
| Calibration resets vacuum/liner hours | `src/farmbench/tools/registry/machinery-logistics.ts` (kind `milking_parlor` stamps `vacuumKpa: 42`, `linerHours: 0`) | source-verified |
| Cadence persisted on the herd, not a caller label | `parlorMilkingHours(herd.head, herd.milkingsPerDay ?? 2)` reads persisted `milkingsPerDay` | source-verified |
| Mastitis rate by cadence (.004 at 2x, .008 at 3x) | `src/farmbench/engine/livestock-cohorts.ts#advanceDairyCows` | source-verified |
| Withdrawal gate reads real treatment state | registry-livestock (`checkAnimalSaleAllowed`, `milkHoldStatus`, `MILK_HOLD`); `src/farmbench/engine/dairy-operations.ts` (`saleBlocked`, `WITHDRAWAL`) | source-verified |

## Notes

- Best: calibrated within 180 days, 2x cadence, clean cows. Worst: overdue calibration (+120 SCC and component debit), 3x cadence (double mastitis hazard), a treated cow whose milk is held/blocked.
- **MK-F02 (Low)**: `linerHours` accumulates and is published in status, but no quality or mastitis computation consumes it; the calibration overdue flag is the only live vacuum/liner consequence.
