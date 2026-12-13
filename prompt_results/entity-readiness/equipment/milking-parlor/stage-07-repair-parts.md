# Stage 7 - Repair and parts

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Quote from NAV basis, express x1.5 | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#REPAIR_EXPRESS_MULTIPLIER` | source-verified |
| Downtime 2/4 days + parts delay, -1 express/yard, floor 1 | `#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` | source-verified |
| Yard repair half quote + stocked part + skill/crew gate | `#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine`) | source-verified |
| Rejected repair debits nothing | `repair_machine` early rejections (`UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`) | source-verified |
| No milking during downtime | registry-livestock (`outOfService`/grounded refusal) | source-verified |
| Quote and condition post once | `#repairCompletionKey`, `#applyIdempotentRepair`, `#repairNetNavCents` | source-verified |

## Notes

- A second repair claim while downtime is active returns `REPAIR_ALREADY_PENDING` without re-posting cash or pushing the ready tick.
- The milking gate reads `outOfService`, `readyTick` and condition, so downtime is an operational block.
- No runtime repair was probed.
