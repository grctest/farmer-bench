# Stage 7 - Repair and parts

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Quote from NAV-consistent resale basis, express x1.5 | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#REPAIR_EXPRESS_MULTIPLIER` | source-verified |
| Downtime 2 or 4 days + parts delay (0 stock / 5 peak / 2 otherwise), -1 express, -1 yard, floor 1 | `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` | source-verified |
| Yard repair: half cash quote plus stocked part, crew labour and skill gate | `src/farmbench/engine/machinery.ts#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine`) | source-verified |
| NAV debit once; repair gain uses the scored basis | `src/farmbench/engine/machinery.ts#repairValueGainCents`, `#repairNetNavCents` | source-verified |
| Duplicate repair idempotency and resume list | `src/farmbench/engine/machinery.ts#repairCompletionKey`, `#isRepairDuplicate`, `#applyIdempotentRepair`, `#pausedWorkOrderIdsForMachine` | source-verified |

## Notes

- A repair already in progress owns the machine until its ready tick (`REPAIR_ALREADY_PENDING`), so a second claim cannot re-post cash or extend downtime.
- The repair tool persists `repairResumeWorkOrderIds` from scheduler state rather than inferring paused orders; `get_machinery_status` publishes them.
- Express is a genuine 1.5x cash quote; yard is half labour plus the stocked part. Both routes are source-verified; no runtime repair was probed.
