# Stage 7 - Repair and parts

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Quote from NAV-consistent basis, express x1.5 | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#REPAIR_EXPRESS_MULTIPLIER` | source-verified |
| Downtime formula and parts delay | `#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` | source-verified |
| Yard repair half quote + stocked part + skill gate | `#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine`) | source-verified |
| NAV true cost once | `#repairValueGainCents`, `#repairNetNavCents` | source-verified |
| Per-machine idempotency and resume list | `#repairCompletionKey`, `#isRepairDuplicate`, `#applyIdempotentRepair`, `#pausedWorkOrderIdsForMachine` | source-verified |

## Notes

- `repair_machine` takes a `machineId`; quotes, cash and NAV writes apply to that unit. A repair in progress returns `REPAIR_ALREADY_PENDING` until its ready tick, so a retry cannot double-charge either truck.
- The resume list is persisted on the machine (`repairResumeWorkOrderIds`) and published by status; the first truck's paused orders are not in the second truck's list.
- No runtime repair was probed.
