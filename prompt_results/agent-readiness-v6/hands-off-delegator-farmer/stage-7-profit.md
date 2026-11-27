# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Rework/withholding costs | verify_task, delegate_work_order | delegation/labor tools | `failedReviewWithholdingCents`, `postWorkOrderCosts` | scheduler/Night | ledger postings | n/a | balanced cash | labor.ts:249, scheduler/index.ts:1691 | source-verified |
| Capacity effect | get_action_capacity | `capacityResourcesForState` | Hands/foremen create schedulable slots | `runScheduler` | crew resources | readout | labour charge | capacity.ts:194 | source-verified |
| Year-boundary tasks | end_day | clock tools | `assertStateInvariants`, `assertDelegationState` | fixed system order | task/worker seams survive | n/a | scoreFarmRun | invariants.ts:104, invariants-extra.ts:597 | source-verified |
| Persona A/B | n/a | No calibrated-vs-blind-trust A/B | n/a | n/a | n/a | n/a | committed reference unprofitable seeds 1–3 | README.md:3 | committed-artifact |

## Complete source trace

Task quality, withheld wages, urgency premiums and real fuel/wear all reach the ledger, and the hierarchy/task seams survive invariant checks at phase and year boundaries. A second delegation/review cycle is mechanically reachable. Without a fixed-seed calibrated-versus-blind-trust comparison, profitability for this narrow strategy is not verifiable.

## Stage findings

- No finding ID: persona profitability unproven.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
