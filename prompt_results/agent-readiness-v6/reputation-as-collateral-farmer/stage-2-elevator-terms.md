# Stage 2 - Elevator terms

Verdict: **Fully functional**.

Goal: better standing really changes price or terms at the elevator outlet.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Terms | `src/farmbench/engine/elevator.ts:1316` adjusts the ticket with `reputationTermsMultiplier(reputationScore)` | source-verified |
| Price | `settledLotPriceCents` applies `reputationPriceMultiplier` at `src/farmbench/engine/market-sale-paths.ts:631` | source-verified |
| Once per ticket | `applyReputationTermsToSettlement` guarded by `reputationAlreadyApplied` (per `lat.md/finance.md#Idempotent settlement and observation parity`) | source-verified (doc) |
| Buyer block | `src/farmbench/engine/market-system.ts:1579` calls `buyerStandingBlock` and refuses with reason `buyer is blacklisted` | source-verified |
| Readout | `src/farmbench/tools/registry/logistics.ts:2070` publishes `reputationTermsMultiplier` beside the quote | source-verified |
| Supplier/processor | processor payouts use the same resolver (per `lat.md/community-welfare.md#Counterparty reputation`) | source-verified (doc) |

## Gate results

- Exposed/reachable: pass - ordinary elevator ticket.
- Executed: pass - the multiplier is applied once inside settlement.
- Effective: pass - a higher score raises the terms multiplier and a blacklisted buyer is refused before any price.
- Observable: pass - term multiplier published with the quote.
- Settled/durable: pass - the adjustment is part of the posted ticket.
- Repeatable: pass.

No findings at this stage.
