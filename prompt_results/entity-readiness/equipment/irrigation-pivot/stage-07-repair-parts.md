# Stage 7 - Repair and parts

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Repair quote from NAV basis, express x1.5 | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#REPAIR_EXPRESS_MULTIPLIER` | source-verified |
| Downtime 2/4 days + parts delay, -1 express/yard, floor 1 | `#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` | source-verified |
| Yard repair half quote + stocked part + skill gate | `#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine`) | source-verified |
| NAV debits once | `#repairValueGainCents`, `#repairNetNavCents`, `#repairCompletionKey`, `#applyIdempotentRepair` | source-verified |
| Burst pipe is a persisted, repairable consequence | `src/farmbench/engine/water-rights.ts#burstPipeOutcome`, `#BURST_PIPE_REPAIR_COST_CENTS` (65,000), `#BURST_REPAIR_WINDOW_DAYS`; Night stamp in `src/farmbench/engine/agronomy-field-weather.ts`; repair path in `src/farmbench/engine/water-operations.ts` (`clearBurstWithContainment`) | source-verified |

## Notes

- A missed winterisation stamps `burstUntilDay` and a repair work order with the 65,000 c bill from the same cost authority; containment posts a one-shot cleanup and clears the stamp (stage 8/11).
- `repair_machine` prices the pivot; the burst repair is the field water system's own persisted path, not a notice.

