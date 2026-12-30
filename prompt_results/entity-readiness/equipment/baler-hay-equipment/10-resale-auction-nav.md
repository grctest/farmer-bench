# 10. Resale, auction and NAV

## Scope

`resaleValueAtCondition` prices the baler from real condition and hours; `auctionRealisedGrossCents` applies 3% commission + 15,000¢ transport, 4%/yr depreciation with a 0.4 floor, ±10% noise, 7,500¢ relist; `scoreFarmRun` counts the implement in NAV; lease return removes it; no double-post.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Resale from condition (and hours/age) | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (493), `#realisticResaleValueCents` (569), `#machineSaleQuoteCents` | source-verified | Pass |
| Commission 3% + transport 15,000¢ | `machinery.ts#AUCTION_COMMISSION_RATE` (0.03), `#AUCTION_TRANSPORT_CENTS` (15_000), `#auctionSettlement` (2218) | source-verified | Pass |
| ±10% noise | `#AUCTION_MARKET_NOISE_PCT` (0.1), `#auctionRealisedGrossCents` (2058) | source-verified | Pass |
| Relist fee 7,500¢ | `#AUCTION_RELIST_COST_CENTS` (7_500); `settle_machine_auction` charges once (`feeOnceKey`) | source-verified | Pass |
| Depreciation curve: live 5%/yr to 0.4 floor | `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (122; `aging = min(0.4, ageYears × 0.05)`) | source-verified | Pass (live) — legacy 4% constants remain (F-BAL-07) |
| NAV counts implement | `src/farmbench/engine/scoring.ts#scoreFarmRun` (1408) machinery bucket sums `machine.resaleValueCents` | source-verified | Pass |
| NAV counts bale inventory | `scoreFarmRun` inventory bucket; `inventory` haircut 0.85 | source-verified | Pass |
| Lease cannot be sold; repossessed at expiry | `sell_machine`/`list_machine_auction` `LEASED_MACHINE`; `repossessExpiredLeases` | source-verified | Pass |
| No double-post across auction settle | `settle_machine_auction` posts once and filters the machine out; a second settle returns `AUCTION_CLOSED` | source-verified | Pass |
| Hammer capped at persisted NV mark × 1.1 | `machineryAuctionQuoteFor` (`authorityCeilingCents`) | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `sell_machine` (order 45), `list_machine_auction` (45.5), `settle_machine_auction` (45.6), `relist_machine_auction` (45.7); `get_machinery_status` publishes `resaleValueCents`, `saleQuoteCents`, `bookValueCents`. |
| Registration / availability | `machineryToolEntries` + `auctionToolEntries`; M/A/E. |
| Handler | `sell_machine` quotes `machineSaleQuoteCents`, nets 3% + 15,000¢, ignores caller price; `list` creates a listing; `settle` draws the hammer (`auctionRealisedGrossCents`), compares the reserve, or records `not_sold` + one 7,500¢ fee. |
| Engine mutation | `sellMachine` removes the machine (and clear detach bindings) and posts `cash` (`equipment` credit, gain/loss); auction settle does the same and marks the listing `sold`. |
| Scheduler / Night caller | `repossessExpiredLeases` at Night for leases. |
| Persisted state & invariants | `state.machineAuctions[]`, `state.machinery.machines`, ledger `equipment`/`other_income`/`equipment_disposal_loss`. |
| Observation / alert | `MACHINE_AUCTION_UNSOLD` notice → `relist_machine_auction`; status exposes quote marks. |
| Ledger / NAV settlement | `cash` debit, `equipment` credit, gain/loss posted once; `scoreFarmRun` NAV drops the machine. |
| Exact source symbol(s) | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#auctionRealisedGrossCents`, `#auctionSettlement`; `src/farmbench/tools/registry/machinery-auction.ts#machineryAuctionQuoteFor`; `src/farmbench/engine/scoring.ts#scoreFarmRun`. |

## Findings

- **F-BAL-07 (Low)** — legacy 4%/yr auction constants still exported (the live hammer uses 5%/yr).

## Stage status

**Partially functional (source-verified)** — live disposal/NAV is correct; the stale constants remain. No runtime probe.
