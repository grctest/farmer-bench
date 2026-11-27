# Stage 6: emergencies

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| set_labour_reserve | set_labour_reserve / manage labour | labor.ts tool path | `setLabourReserve` (labour-management.ts:204) | No Night caller for resolver | reserve bond seam | result only | bond isolated | labor.ts:1521 | source-verified |
| resolve_night_emergency | resolve_night_emergency action | Public tool in labor.ts:1608 | `resolveNightEmergency` + `reserveDrawCostCents` | None at Night (H-01) | bond/wage outcome in result | n/a | loss/wage cash | labour-management.ts:273,283 | source-verified |
| Caller-trusted wage/hours | resolve_night_emergency | M/A/E phase action | Published emergency kinds/hours/wage in handler | n/a | n/a | n/a | caller values flow to cost | labour-management.ts:273 | source-verified |
| Owner-unavailable alternatives | assign_task, delegate_work_order, rest_until_fit | Registered in labor/delegation groups | `isOwnerUnavailable`, `ownerRecoveryGuidance` | Dispatcher capability gate | worker/task seams | enabling tools in blocked-capability response | urgency premium on short-notice hire | wellbeing-system.ts:418,494 | source-verified |

## Complete source trace

`isOwnerUnavailable` and `ownerRecoveryGuidance` are live in the dispatcher and observation layers, and blocked owner-only capabilities offer the three alternatives with an urgency premium (`URGENCY_HIRE_PREMIUM_CENTS` = 5,000 in the labor registry). The emergency resolver itself is only reachable by an explicit tool call (H-01); no Night system invokes it, so "after-hours cover" is a Manual Evening decision rather than an automatic Night pass.

## Stage findings

- H-01: no Night trigger for the emergency resolver.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
