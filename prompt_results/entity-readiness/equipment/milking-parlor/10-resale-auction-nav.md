# Stage 10 — Resale, auction and NAV

**Stage verdict: Fully functional** (disposal truth is live; MP-USED-NAV is an acquisition-pricing defect carried here).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `resaleValueAtCondition` prices from `fullConditionValueCents` × condition | `engine/machinery.ts#resaleValueAtCondition`, `#assetFullConditionValueCents` | source-verified | Pass |
| Auction applies 3% commission + 15,000¢ transport, 4%/yr depreciation with 0.4 floor, ±10% noise | `machinery.ts#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR`, `#AUCTION_MARKET_NOISE_PCT`, `#auctionRealisedGrossCents`, `#auctionSettlement` | source-verified | Pass |
| 7,500¢ failed-sale fee posted once; relist free | `machinery.ts#AUCTION_RELIST_COST_CENTS`; `machinery-auction.ts#auctionToolEntries` (settle/relist) | source-verified | Pass |
| `scoreFarmRun` counts the asset and receivable in NAV; lease return removes the asset | `engine/scoring.ts:780` (sum of `resaleValueCents`), `:102`, `:240` (lease rent excluded from liabilities); Night lease-return removes leased machines | source-verified | Pass |
| No sale posts twice across a tick or year boundary | `machinery-auction.ts` `AUCTION_CLOSED`/`NEEDS_RELIST`/`ALREADY_LISTED`/`closeMachineAuctionListings`; `machinery.ts#sellMachine` | source-verified | Pass |
| Used acquisition NAV below price (carried from stage 1) | `buy_machine` handler + `realisticResaleValueCents` + `scoring.ts:780` | source-verified arithmetic | **MP-USED-NAV (Medium)** |

## Complete trace

- **Tool/action/schema.** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`machinery` domain, `M/A/E`); `configureToolEntries` alias resolves `configure_machine` (no duplicate). Reserve key `reservePriceCents`/`reserve_price_cents`.
- **Registration/availability.** `auctionToolEntries` are spread into `machineryToolEntries` (line 1607); TOOL_REGISTRY uniqueness; leased kit refused with `LEASED_MACHINE`; kit bound to a live work order refused with `MACHINE_IN_USE`; lien gate `lienSaleGuard`.
- **Handler/mutation.** `list_machine_auction` stamps an `open` listing with a gross-basis reserve. `settle_machine_auction` computes `bookCents = fullConditionValueCents(machine)`, draws `auctionRealisedGrossCents` on the `machinery.auction` stream (condition × hours × age × ±10% noise), checks `auctionMeetsReserve`; on failure posts one 7,500¢ `contractor_expense`/`cash` line, stamps `not_sold` + `relistCostCents`; on success `auctionSettlement` nets 3% commission + 15,000¢ transport, settles cash/equipment/gain/loss once, removes the machine and marks the listing `sold`. `relist_machine_auction` never recharges the fee.
- **Scheduler/Night.** `closeMachineAuctionListings` is shared by `sell_machine` and unknown-machine settlement paths so a ghost listing cannot occupy a bounded auction slot; Night lease-return removes expired leased machines.
- **Persisted state/invariants.** `state.machineAuctions[]` with `status`, `realisedPriceCents`, `relistCostCents`; `state.machinery.machines[]` membership; `state.ledger`; scoring NAV/machinery and `leaseRentLiability` memo.
- **Observation/alert.** `get_machinery_status` publishes `saleQuoteCents`, `bookValueCents`, `resaleValueCents`, `fullConditionValueCents`, `conditionAtResaleCents`, `estimatedAgeYears`, `catalogResaleAnchorCents`; auction responses disclose `grossCents`, `noisePct`, `commissionCents`, `transportCents`, `proceedsCents`, `gainCents`, `lossCents`.
- **Ledger/NAV.** One posting per terminal auction/sale; `auctionSettlement` uses a stable full-condition basis so hammer and NAV agree; failed-sale fee once per listing.
- **Repeat/economical.** A second settle of a `sold`/`withdrawn` listing returns `AUCTION_CLOSED`; `not_sold` requires relist; a relist keeps the paid fee. No runtime probe.

Back to [pack index](README.md).
