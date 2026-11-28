# Stage 5: stop breaches

**Verdict:** Not functional for proactive stop.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Cutoff compared with field weather before booking | `get_spray_stop_status` | `weatherForSprayStop` live in observability | n/a (read-only) | n/a | n/a | cutoff readout | n/a | observability.ts:2556 | source-verified |
| Breach priced at completion | `spray_field` completion | `priceSprayStopBreach` called from crop-operations | posts breach charge after execution | scheduler completion | violation record | notice | ledger charge once | crop-operations.ts:863-868 | source-verified |
| Scheduler does not re-evaluate the cutoff | `activate_work_order`, scheduler advance | `stopRule` present as effect data only | no pause path | `runScheduler` runs pass | effect data | no breach notice mid-pass | n/a | scheduler/work-orders.ts:56-58,185 | source-verified |
| Non-destructive retry/rebook | tool surface | queued/activated orders remain recoverable via pause/resume | n/a | n/a | order status | enabling hints | n/a | scheduler tool entries | source-verified |

## Complete source trace

The agent can compare the ticket cutoff with observed weather before booking, but once an order is queued/activated the scheduler executes it without re-checking the stop rule. `priceSprayStopBreach` evaluates the breach only at completion, after chemical and labour are spent (T-02). Violation records and complaint routing persist, and rebooking is non-destructive, but the "stop discipline" edge is a post-hoc price rather than a per-phase action.

## Stage findings

- T-02: breach discovered at completion rather than before/during execution.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
