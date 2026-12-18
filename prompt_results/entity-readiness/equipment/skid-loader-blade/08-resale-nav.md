# Stage 8 — Resale and NAV

**Verdict: Fully functional** (economic caveat BLF-USED-NAV). `sell_machine`, auction settlement, lien gate and NAV settlement on `skid_loader_blade` are source-wired and settle once; the blade contributes to NAV as a separate machine.

**Persona:** seed `3`, `standard`, 365 days. **Runtime:** not re-probed; source-verified.

## Evidence matrix

| Gate | Public tool / action & schema | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `sell_machine` order 45, `list/settle/relist_machine_auction` 45.5–45.7 (`machinery`, `M/A/E`) | single registration each; caller price keys echoed `ignoredArgs` | `machineSaleQuoteCents` → `auctionSettlement` (3% + 15,000¢ transport), ledger post, machine removed, listings closed | n/a (synchronous) | `machinery.machines`, ledger POST ids, auction listing status | status `saleQuoteCents` | cash debit/equipment credit + gain/loss | `registry/machinery.ts#sell_machine` (1460), `machinery.ts#auctionSettlement` (2106) | source-verified | Pass |
| Lien gate | `sell_machine`, `pay_off_lien`, `release_lien` | n/a | `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` (`release_lien`) | n/a | pledge/lien artifacts | specific refusal | no cash moves | `registry/machinery.ts#sell_machine` (1489–1503) | source-verified | Pass |
| Lease/busy gate | `sell_machine` | n/a | leased → `LEASED_MACHINE`; bound → `MACHINE_IN_USE` (`cancel_work_order`) | n/a | n/a | recovery hints | n/a | `sell_machine` (1478–1519) | source-verified | Pass |
| Auction | `list/settle/relist_machine_auction` | tool descriptions publish reserve/fee rules | failed reserve posts 7,500¢ once at settlement; relist free | seeded `machinery.auction` stream | `relistCostCents`, listing status | notices/opportunities | commission + transport + fee | `registry/machinery-auction.ts` (31–519) | source-verified | Pass |
| NAV | `get_nav_breakdown` | computeNav read | machinery bucket = sum of each `machine.resaleValueCents` | n/a | resale recomputed via `withRecomputedResale` | resale slice in observation | holds + forced haircuts (machinery 0.75 forced) | `scoring.ts#computeNav` (780, 1056) | source-verified | Pass |

## Complete trace

- **Primary sale.** `sell_machine` refuses a leased or bound machine and a liened asset, computes `grossCents = machineSaleQuoteCents(machine, clock)` — condition applied once, hours/age depreciation and the 0.75 retained haircut via `realisticResaleValueCents` — then `auctionSettlement` nets the 3% commission (`AUCTION_COMMISSION_RATE = 0.03`) and flat 15,000¢ transport (`AUCTION_TRANSPORT_CENTS`). It posts a balanced ledger entry (cash debit, equipment credit, `other_income` gain or `equipment_disposal_loss`), calls `sellMachine` to remove the asset, and closes any auction listing. Caller price/transport labels are echoed in `ignoredArgs`. A second call finds no machine → `UNKNOWN_MACHINE`, so no double cash.
- **Auction path.** `list_machine_auction` seeds the hammer from book/condition/hours/age/market noise and compares the reserve against gross; `settle_machine_auction` settles a sale or records `not_sold` with a one-time 7,500¢ fee; `relist_machine_auction` reopens without recharging. Leased kit is refused.
- **NAV.** `computeNav` sums each machine's persisted `resaleValueCents` into the machinery bucket, so the blade is a separate NAV asset, not folded into the loader. Forced-liquidation applies the machinery haircut (0.75). `scoring.ts#structureNavBasisCents` and environmental quality price the structure the blade helps construct.
- **Economic caveat (BLF-USED-NAV).** A used blade purchased for 90,000¢ enters NAV at only ~39,150¢ (arithmetic in stage 2 / findings doc); the sale quote therefore starts well below the price paid. This is a materially misleading acquisition basis but not a double-post or mint.

**Finding(s):** BLF-USED-NAV (Medium, open, shared with stage 2). Back to the [pack index](README.md).
