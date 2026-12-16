# Stage 5 — Withdrawal and sale gates

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does copper withdrawal persist in ticks/days and block every live-animal and product outlet through the authoritative gate, with correct herd vs cohort/individual codes and an observable release path?

## Trace

| Element | Value |
|---|---|
| Gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`; herd scope `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (1706) |
| Withdrawal | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` |
| Persistence | treatment records on the herd and per-head copper stamps; 28 days = 112 ticks
| Outlets | every live-animal, product and processor path calls the shared gate
| Release | after the ticks lapse the gate clears; per-head stamps carry day ordinals (`copperWithdrawalUntilDay`)
| Observation | withdrawal clock with blocking treatment and days remaining (`observe-views.ts#herdWithdrawalClocks`)
| Ledger/NAV | none
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled **partial** (cap case); Repeatable pass.

## Gap (MN-01)
With more than 100 head, only capped stamps exist, so the gate cannot enumerate a herd-wide group withdrawal; different detail tiers can observe different blocks. Fix in [findings-and-fixes.md](findings-and-fixes.md).
