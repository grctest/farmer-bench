# Stage 7 - Repair and parts

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Quote from NAV basis, express x1.5 | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#REPAIR_EXPRESS_MULTIPLIER` | source-verified |
| Downtime 2/4 days + parts delay, -1 express/yard, floor 1 | `#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` | source-verified |
| Yard repair half quote + stocked part + skill/crew gate | `#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine`) | source-verified |
| Quote payable once; rejected repair no cash/condition change | `#repairCompletionKey`, `#isRepairDuplicate`, `#applyIdempotentRepair`; `repair_machine` early rejections | source-verified |
| No mixing during downtime | `mix_tmr` refuses `outOfService === true` | source-verified |
| NAV debits true cost once | `#repairValueGainCents`, `#repairNetNavCents` | source-verified |

## Notes

- A repair in progress returns `REPAIR_ALREADY_PENDING`; a rejected repair (unknown machine, invalid gain, full condition) returns unchanged state.
- The wagon is blocked from mixing while `outOfService` is set, so downtime is a real operational gate.
- No runtime repair was probed.
