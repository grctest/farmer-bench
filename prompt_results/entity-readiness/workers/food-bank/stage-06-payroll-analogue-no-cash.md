# Stage 6 — Payroll analogue: no cash, only standing

## Claim under audit

Does a donation post no cash and no receivable, is inventory debit matched by a genuine transfer, and does scoring/invariants treat the lot as removed without revenue?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/community.ts#commitDonation:218-260` | source-verified | writes receipt + standing points, no sale settlement |
| `engine/scoring.ts:399-422` | source-verified | donated points neutralized; no NAV credit for gift |
| `engine/community.ts#buildSettlementTicket` is NOT called by `donate` | source-verified | no receivable minted by product gift |
| `tools/registry/community.ts:1346-1366` (cash gift) | source-verified | charity debit of real cash; no receivable |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | `donate` product | donation-only tool | inventory debited, receipt written | n/a | `FoodBankIntakeState` | transferId in `data` | no revenue; NAV neutral | `community.ts:1281-1317` | source-verified |
| Settled | `donate` cash | donation-only tool | cash debited to charity | n/a | receipt with amountCents | amount in `data` | no receivable | `community.ts:1346-1366` | source-verified |
| Boundary | `trade_with_neighbour` | no kind gate | sale ledger posts cash/receivable | n/a | — | — | cash minted to food bank possible | `community.ts:760-829` | source-verified (gap) |

## Verdict

**Partially functional.** The donation path itself mints no cash/receivable and NAV neutralizes donated points, but the un-gated sale path can route cash to the food bank (**FB-01**). Runtime not re-probed.

## Regression scenarios

Positive: a product gift leaves cash and receivables unchanged. Negative: `trade_with_neighbour` to the food bank must fail after FB-01; no path converts a gift into a second sale.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
