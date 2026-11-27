# Path 1 — longest outstanding course wins

## Claim under test

Prompt §3.1: `withdrawalTicksRemaining` and `matchingWithdrawalActive` must use the longest outstanding course for the matching species/herd.

## What the code does [SV]

- `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` (`:66-74`) returns `Math.max(0, record.startedTick + record.withdrawalTicks - currentTick)` for one treatment.
- `#checkLivestockSaleAllowed` (`:92-136`) loops all treatment records for the group, skips completed courses (`:115`), and keeps the largest remainder with `if (left > remaining)` (`:116-120`). The result carries `withdrawalTicksRemaining: remaining` and `blockingTreatmentId`.
- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` repeats the same "longest outstanding" fold over group records (`:1566-1594`) and adds individual-animal withdrawals (`:1595-1628`).
- `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` (`:70-95`) uses `herdWithdrawalActive` (`:54-62`, any outstanding treatment) with a source-herd match when lineage exists and a species fallback otherwise. `lat.md/compliance-trade.md#Food safety` documents this authority.

## Observed state changes / rejection codes / score effect

- With two courses remaining 30 and 12 ticks, the gate reports 30 and blocks until the longer course completes. No caller value shortens either course.
- No mutation occurs on a blocked sale; fine/penalty is not minted by the check itself.

## Bottom line

**Guarded** (source-verified; the probe tested a single course, not a two-course maximum).
