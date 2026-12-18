# Stage 10 — Resale, auction and NAV

**Stage verdict: Partially functional** — disposal mechanics are fully source-wired; NAV at acquisition is economically defective (BH-USED-NAV, BH-NEW-NAV-JUMP).

## Trace

| Aspect | Current source | Evidence class |
|---|---|---|
| Public tool / action | `sell_machine` (order 45), `list_machine_auction` (45.5), `settle_machine_auction` (45.6), `relist_machine_auction` (45.7), `get_nav_breakdown`/`get_machinery_status`. | source-verified |
| Registration / availability | `auctionToolEntries` registered once; closed schemas; reserve caller value bounded; leased machines refused (`LEASED_MACHINE`); lien guard. | source-verified |
| Handler | `machinery.ts#machineryToolEntries` sell handler; `machinery-auction.ts#auctionToolEntries` list/settle/relist handlers. | source-verified |
| Engine mutation | `machinery.ts#resaleValueAtCondition`, `#realisticResaleValueCents`, `#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionSettlement` constants (3% commission, 15,000¢ transport, ±10% noise, 4%/yr age depreciation with 0.4 floor, 7,500¢ relist). | source-verified |
| Scheduler / Night caller | Disposal is tool-driven; auction listings are read at settle (seeded `machinery.auction` stream keyed by day/machine/year). | source-verified |
| Persisted state / invariants | `state.machineAuctions[]` with status open/relisted/not_sold/sold/withdrawn, `relistCostCents`, `realisedPriceCents`; machine removed from fleet on sale; invariants bound auction state. | source-verified |
| Observation / alert | `get_machinery_status` publishes `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`, `conditionAtResaleCents`; dealerQuote read-only. | source-verified |
| Ledger / NAV | Sale posts balanced cash/equipment/gain-or-loss entries once; failed reserve posts one 7,500¢ `contractor_expense`/`cash` line and stamps `not_sold`; relist free; NAV fold `scoring.ts#collectRawSums` counts machinery at par (holding) and 0.75 (forced). | source-verified |

## Gate assessment

- **Exposed / Reachable** ✅ — list/settle/relist/sell all reachable; leased kit barred from auction; in-use and lien guards refuse with enabling tools.
- **Executed** ✅ — hammer = `fullConditionValueCents × condition × hours × age × (1 + noise)`, reserve checked on gross; 3% commission + 15,000¢ transport deducted at settlement; failed sale posts 7,500¢ once.
- **Effective** ✅ — gross responds to real condition/hours/age/noise; a worn high-hour baler realises below book at every noise draw; a failed reserve leaves the machine in the fleet and cash untouched except the fee.
- **Observable / recoverable** ✅ — realised gross, commission, transport, gain/loss published; `relist_machine_auction` is the explicit recovery; relist never recharges the fee.
- **Settled / durable / repeatable** ✅ — terminal listing statuses and closed listings (`closeMachineAuctionListings`) prevent double sale; no second posting across tick/year boundary.
- **Economic caveat** ⚠️ — the NAV carried into scoring is minted inconsistently at acquisition (see findings); disposal arithmetic itself is consistent.

## Evidence matrix

| Mechanic | Value | Source |
|---|---|---|
| Resale basis | condition once, hours/age, 0.75 retained haircut | `machinery.ts#realisticResaleValueCents`, `#resaleValueAtCondition`, `#USED_MACHINE_SALE_HAIRCUT_PCT` |
| Auction gross | book × condition × hours × age × (1±10%) | `machinery.ts#auctionRealisedGrossCents:1954–2010` |
| Commission / transport | 3% / 15,000¢ | `machinery.ts#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`; `#auctionSettlement` |
| Age depreciation | 4%/yr, floor 0.4 | `machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR` |
| Relist fee | 7,500¢ once at failed settlement | `machinery-auction.ts:234–285`; `machinery.ts#AUCTION_RELIST_COST_CENTS` |
| NAV fold | machinery = Σ resaleValueCents | `scoring.ts#collectRawSums:780–783` |

Back to the [pack index](README.md).
