# Stage 10 — Resale, auction and NAV value

**Stage verdict: Fully functional**
Evidence: **source-verified** + **committed-artifact**. No runtime probe.

## Evidence matrix

| # | Claim | Exact source symbol | Result | Class |
|---|---|---|---|---|
| 10.1 | `sell_machine` / `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` all exposed once | `tools/registry/machinery.ts#1460-1605`; `tools/registry/machinery-auction.ts#27-513`; uniqueness cross-check | Pass | source-verified |
| 10.2 | Resale from `resaleValueAtCondition`/`realisticResaleValueCents`; no buyer price | `machinery.ts#506-518, #580-595`; `machinery.ts#IGNORED_SELL_MACHINE_PRICE_KEYS#1468-1470`; auction `dealerQuote.ignoredArgs#123, #288, #381, #507` | Pass | source-verified |
| 10.3 | Auction nets 3% commission + 15,000c transport | `machinery.ts#AUCTION_COMMISSION_RATE=0.03#1820`, `#AUCTION_TRANSPORT_CENTS=15000#1823`, `#auctionSettlement#2106-2125` | Pass | source-verified |
| 10.4 | ~4%/yr depreciation to 0.4 floor, ±10% noise | `machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR=0.04#1835`, `#AUCTION_MIN_AGE_FACTOR=0.4#1837`, `#AUCTION_MARKET_NOISE_PCT=0.1#1826`, `#auctionRealisedGrossCents#1954-2010` | Pass | source-verified |
| 10.5 | 7,500c relist fee charged once at failed settlement, relisting free | `machinery.ts#AUCTION_RELIST_COST_CENTS=7500#1829`; `machinery-auction.ts#234-290` (fee posted on `not_sold`, `relistCostCents` stamped), `#489-508` (`relistFeeCents: 0`) | Pass | source-verified |
| 10.6 | Lien-release gate honoured on every outlet | `machinery.ts#lienSaleGuard#1489-1503`; `machinery-auction.ts#192-207` (settle), `#456-470` (relist); `SALE_REQUIRES_LIEN_RELEASE` + `release_lien` | Pass | source-verified |
| 10.7 | Starting 2,200,000c anchor, cash/receivable/NAV post once | `scenario.ts#586-640` (anchor → full basis → recomputed resale); `scoring.ts#780-783` NAV sum; `machinery.ts#withRecomputedResale#561-574` single condition/resale write | Pass | source-verified |
| 10.8 | Direct-sale and auction bases agree | Direct sale uses `machineSaleQuoteCents` = realistic basis (165,000c opening); auction uses `fullConditionValueCents` = 3,666,667c → gross ~637,000c pre-noise | Divergent by design (documented in `lat.md/machinery-labor.md#Acquisition and auctions`) — not a defect, noted for economics | source-verified |

## Complete trace

- **Public tool / action + schema.** `sell_machine` (`machinery`, `sell`, `M/A/E`, generated closed schema; price keys echoed in `ignoredArgs`); `list_machine_auction` (`machinery`, `list_auction`, `M/A/E`, optional integer `reservePriceCents`); `settle_machine_auction` (`machinery`, `settle_auction`, `M/A/E`); `relist_machine_auction` (`machinery`, `relist_auction`, `M/A/E`); `get_machinery_status` (`machinery`, `status`, `*`).
- **Registration and availability.** Four distinct names, one registry source file each; all require an existing (non-leased, unbound, lien-cleared) machine; auctions bounded by `FOUNDATION_BOUNDS.maxMachineAuctions#78-87`.
- **Handler.** `sell_machine#1466-1603`: leased/lien/in-use gates, `grossCents = machineSaleQuoteCents(machine, clock#1522)`, `auctionSettlement`, gain/loss ledger, `sellMachine` asset removal, `closeMachineAuctionListings`. Auction handlers: `list#37-126` (reserve validation, status `open`), `settle#138-384` (reserve vs `auctionHammerWithReserve`, failed-fee or sale posting), `relist#396-509` (status `not_sold` only, free).
- **Engine mutation.** Machine removed from `state.machinery.machines`; listing status `open`/`relisted`/`not_sold`/`sold` with `realisedPriceCents`/`relistCostCents`; ledger cash debit and equipment credit; `closeMachineAuctionListings#522` cleans ghost listings.
- **Scheduler / Night caller.** Resale valuation is tool-driven, not tick-driven; `repossessExpiredLeases` (`machinery-system.ts#679`) removes leased assets at expiry; NAV fold runs in the `scoring` tick slot (`tick.ts#26-43`).
- **Persisted state and invariants.** `machine.resaleValueCents`, `fullConditionValueCents`, `purchaseCostCents`, `state.machineAuctions`, ledger entries with once-keys; `assertStateInvariants` post-invoke and post-tick; safe-integer resale checked (`invariants.ts#1568-1577`).
- **Observation / alert.** `get_machinery_status#809-821` publishes `catalogResaleAnchorCents`, `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `estimatedAgeYears`; auction data publishes `grossCents`, `noisePct`, `reserveMet`, `commissionCents`, `transportCents`, `proceedsCents`, `bookCents`, `relistFeeCents`; `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `NEEDS_RELIST`, `AUCTION_STATE`, `ALREADY_SETTLED` are specific.
- **Ledger / NAV settlement.** Direct sale: cash debit + equipment credit + `other_income`/`equipment_disposal_loss` balancing (`machinery.ts#1531-1578`). Auction sale: same shape (`machinery-auction.ts#301-348`). Failed reserve: one `contractor_expense`/`cash` 7,500c posting (`#243-261`). NAV sums `machine.resaleValueCents`; no caller price enters any outlet.
- **Exact source symbols.** `engine/machinery.ts#491-518, #561-614, #1820-1850, #1954-2125`; `engine/transaction-friction.ts#122-137`; `engine/scenario.ts#586-640`; `engine/scoring.ts#780-783, #1016-1040`; `tools/registry/machinery.ts#1460-1605`; `tools/registry/machinery-auction.ts#27-513`; `engine/ledger.ts#270-290`.
- **Evidence class.** source-verified; catalog anchor and constants committed-artifact.

## Open-fleet arithmetic (source-derived, not runtime)

| Basis | Value |
|---|---|
| Catalog anchor (`starting_fleet.resale_value_cents`) | 2,200,000c |
| Full-condition basis `round(2,200,000×100/60)` | 3,666,667c |
| Condition-applied `3,666,667×0.60` | 2,200,000c |
| Hours/age appraisal `× (1 − 0.6 − 0.3) × 0.75` | **165,000c NAV and direct-sale quote** |
| Direct sale net `165,000×0.97 − 15,000` | 145,050c |
| Auction gross `3,666,667×0.6×(1/(1+6500/4000))×0.76×(1±0.10)` | ~572,600–699,800c |
| Auction net after 3% + 15,000c | ~540,400–663,800c |

The two outlets differ because direct sale uses the appraisal basis while auction uses the full-condition hammer basis; both are published, caller-proof helpers and the divergence is documented intent, not a caller exploit.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ · Settled ✓ · Repeatable ✓ (source-level). TR-OPEN-RESALE and TR-USED-NAV from the prior audit are resolved in current source.

Back to the [pack index](README.md).
