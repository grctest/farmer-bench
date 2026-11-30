# Stage 10 — Interaction with sale channels and the false-sale guard

## Claim under audit

Is the donation path cleanly separated from `spot_elevator`, `coop_contract` and direct sales, and can a lot be both sold and donated or inherit a settlement ticket?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/community.ts#donate` (`:1200+`) | source-verified | separate tool; no `buildSettlementTicket` call |
| `engine/elevator.ts#buildSettlementTicket` | source-verified | sale-only settlement path |
| `tools/registry/community.ts#trade_with_neighbour:720-829` | source-verified | consumes lots and posts cash/receivable without any kind gate |
| `engine/community.ts#deriveDonationTransferId:248+` | source-verified | replay keyed by lot/source |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `donate` | separate registry entry | inventory debit only | n/a | receipt | transferId | no receivable | `community.ts:1200+` | source-verified |
| Boundary | `trade_with_neighbour` to food bank | no kind gate | sale consumes lot + posts cash | n/a | no cross-tool lock | — | cash to non-cash outlet | `community.ts:730-829` | source-verified (gap) |
| Recovery | double-dispose same lot | inventory check + replay id | second attempt blocks | n/a | lot quantity 0 | insufficient-inventory/duplicate | no double count | `community.ts:1232`, `:198-207` | source-verified |

## Verdict

**Partially functional.** The donation tool itself never builds a settlement ticket and a lot cannot be double-disposed, but the un-gated sale tool breaks channel separation (**FB-01/NB-01**). Runtime not re-probed.

## Regression scenarios

Positive: a lot donated once cannot be sold afterwards. Negative: `trade_with_neighbour` to the food bank must be rejected after FB-01.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
