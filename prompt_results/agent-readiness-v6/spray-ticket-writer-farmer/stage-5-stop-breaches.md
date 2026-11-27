# Stage 5: stop breaches

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Cutoff visible before booking | get_spray_stop_status | observability.ts:2495 | `weatherForSprayStop` reads field weather | n/a | n/a | publishes breach | n/a | spray-ticket-terms.ts:226 | source-verified |
| Breach priced at completion | spray_field | `priceSprayStopBreach` (spray-ticket-terms.ts:266) | Caller in crop-operations.ts | After scheduler execution | violation record + rework hours | notice | labour/cash charge | crop-operations.ts:78, spray-ticket-terms.ts:266 | source-verified |
| Retry/rebook | activate_work_order, pause/resume | schedulerToolEntries | Activation rechecks capacity/qualification | carry-over resume conditions | order status transitions | enablingTool hints | no double charge | scheduler/carry-over.ts | source-verified |

## Complete source trace

The stop rule is published by `get_spray_stop_status` and `priceSprayStopBreach` is a live settlement call, so the breach is not merely advisory. However, there is no activation-time or per-advance re-evaluation: `runScheduler` completes work before `crop-operations.ts` prices the breach. The agent can rebook after the fact through pause/resume and `activate_work_order`, but cannot reliably stop a pass already in progress (T-02).

## Stage findings

- T-02: breach is discovered post-execution.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
