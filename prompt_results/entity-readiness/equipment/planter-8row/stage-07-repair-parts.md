# Stage 7 - Repair and parts

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Quote from NAV basis, express x1.5 | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#REPAIR_EXPRESS_MULTIPLIER` | source-verified |
| Downtime 2/4 days + parts delay, -1 express/yard, floor 1 | `#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` | source-verified |
| Yard half quote + stocked part + skill/crew gate | `#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine`) | source-verified |
| Rejected repair debits nothing | `repair_machine` early rejections | source-verified |
| No planting while under repair | planting activation reads `outOfService`/condition | source-verified |
| Quote and condition post once | `#repairCompletionKey`, `#applyIdempotentRepair`, `#repairNetNavCents` | source-verified |

## Notes

- A repair in progress returns `REPAIR_ALREADY_PENDING`; a retry cannot double-charge.
- No runtime repair was probed.
