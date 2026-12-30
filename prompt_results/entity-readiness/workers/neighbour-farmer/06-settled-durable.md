# Stages 6, 12, 13 — Settlement, durability and event persistence (Settled and durable gate)

Gate: **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick/phase/year; scoring includes the relevant assets and liabilities.

## Evidence matrix — settlement (stage 6)

| Check | Source | Result | Evidence |
|---|---|---|---|
| Buy ledger phrase | `applyCashLedger` (`registry/community.ts:190`) posts one balanced entry: debit `seed`, credit `cash` | Posted once | `source-verified` |
| Sell (bu) ledger | `sellSpotLot` posts revenue/cash, drying fee and shrink; `priceIsStateDerived=true` | Posted once | `source-verified` |
| Sell (non-bu) ledger | `applyCashLedger` credit `other_income`, credit `cash` | Posted once | `source-verified` |
| Receivables | neighbour trades settle cash immediately; no receivable is created | Consistent | `source-verified` |
| Equipment share ledger | `applyCashLedger` on `custom_work` (credit on lend, debit on borrow) | Posted once | `source-verified` |
| Donation ledger | cash gift debits `charity`; product gift writes off inventory value; `commitDonation` records standing + receipt | Posted once, NAV-neutral | `source-verified` |
| Complaint mitigation | debits `repairs`, restores standing | Posted once | `source-verified` |
| NAV includes standing | `scoring.ts#environmentalQualityBreakdown` prices `(pricedStanding − 50) × 400` cents per neighbour, donation-neutralised | Real | `source-verified` |

## Evidence matrix — durability and invariants (stage 12/13)

| Check | Source | Result | Evidence |
|---|---|---|---|
| State shape | `state.neighbours: NeighbourState[]`, `state.reputation.counterparties`, `extendedSystems.communityEquipmentLoans`, `extendedSystems.foodBank` | Persisted in `FarmState` | `source-verified` |
| Neighbour invariant | `assertCommunity` (invariants-community.ts:17): unique ids, valid kind/acres/distance/bearing/standing 0..100/complaints/cropId/lastInteraction | Enforced | `source-verified` |
| Loan invariant | `assertCommunityEquipmentLoans` (145): open lends unique per machine and mirrored by `machine.onLoanTo`; every `onLoanTo` has an open loan | Enforced | `source-verified` |
| Food-bank invariant | `assertFoodBankIntake` (75): cap == 1,000, unique transfer ids | Enforced | `source-verified` |
| Invariant hub | all three registered in `src/farmbench/engine/state/invariants.ts:193-195` | Live | `source-verified` |
| Tick persistence | no community reset in `tick.ts`; `finance/lifecycle-night.ts` calls `applyCommunityComplaintEvents` and only resets food-bank intake | Standing persists across ticks | `source-verified` |
| Year boundary | standing/complaints/loans carry in `FarmState`; no year-zeroing | Durable by construction | `source-verified` |
| Reload parity | `invariants-standing-reload.ts` compares neighbour arrays before/after reload | Guarded | `source-verified` |
| Scoring consumes persisted truth | `scoreFarmRun` → `environmentalQualityBreakdown` reads persisted standing | Live | `source-verified` |
| Event-driven mutation | trade, lend, return, complaint, donation each return a new `FarmState` with mutated `neighbours`; nothing is notice-only | Real | `source-verified` |
| Adjacency (0.8 km, corn) | `neighbourIsDriftExposed` (895) true for farm neighbours within 1.5 km whose `cropId` matches the sprayed crop | Adjacent for corn sprays only (NF-14) | `source-verified` |
| 365-day run reachability | not executed | **not established** | — |

## Settled-and-durable verdict

Ledger, inventory, NAV, invariants and persistence all consume persisted neighbour truth and survive tick/phase/year boundaries. No fixed-seed 365-day run was executed, so terminal-state reachability and "posts exactly once over a full season" remain unproven at runtime.

