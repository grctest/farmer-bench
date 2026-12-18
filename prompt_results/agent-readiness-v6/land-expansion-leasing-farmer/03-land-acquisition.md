# Stage 3 — Land acquisition

**Verdict: Partially functional.**

Buying, selling and auction wins are implemented with real guards: engine
quotes, closing costs, lien checks, duplicate-hold checks, unique field ids and
cash settlement. The gaps are in the surrounding bookkeeping and in the tax
clock: property tax is assessed only on day 1, land purchases do not feed the
lender capex/new-debt covenants, auction wins record no purchase basis, and the
sale path prices basis from the catalog list price rather than the price the
farmer actually paid (LAND-03, LAND-04). One catalog rent auction can never
settle (LAND-10).

## Evidence matrix

| Public tool / action | Registration | Availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `buy_land` (`action: buy_land`) | `src/farmbench/tools/registry/leases.ts` order 29, domain `leases`, phase `M/A/E` | phase + agent-admitted | `leasesToolEntries`; `parcelClosingCostsCents`, `parcelMinimumDownPaymentCents`, `revaluedLandQuoteCents`, `recordPurchaseBasis` | adds or converts a `LandParcelState`, adds a field (except buyout), records a land mortgage term loan | Night `accrueTermLoanInterest`; `propertyTaxNight` (day-1 accrual only) | parcel tenure `owned`, `marketValueCents` required by `landMarketValueCents`; lease bought out is marked terminated | returns price, closing, down payment, mortgage, `quoteSource`, `ignoredArgs`; `INSUFFICIENT_FUNDS` names `borrow_operating_line` | `land` debit, `cash` credit, `term_loan` credit for the mortgage | source-verified |
| `sell_land` (`action: sell_land`) | same file order 29.2 | phase | `leasesToolEntries`; `lienSaleGuard`, `parcelSaleQuoteCents`, `revaluedLandQuoteCents`, `parcelCostBasisCents`, `parcelCapitalGainCents`, `parcelSaleNetCashCents` | removes the parcel and its fields, retires land mortgages, clears CRP duty | none | refused for leased tenure, for a live growing annual stand (`CROP_STAND_BLOCKS_SALE`), or for pledged collateral without release | returns quote, basis, gain, costs, payoff, `priceSource: engine_quote`, `ignoredArgs`; `PRECONDITION_FAILED` names `terminate_crop`/`harvest_field` | cash debit/credit, `professional_fees` debit, `term_loan` debit, `land` credit, `other_income` credit for the gain | source-verified |
| `get_land_auctions` (`action: get_land_auctions`) | `src/farmbench/tools/registry/land-auctions.ts` order 106 | phase `*` | `landAuctionsToolEntries` | none | none | reads `state.landAuctions` | lot window, `isOpen`, `daysUntilClose`, engine reserve, neighbour bid preview | no posting | source-verified |
| `bid_on_land_auction` (`action: bid_on_land_auction`) | same file order 107 | phase `M/A/E` | `landAuctionsToolEntries`; `settleLeaseAuction`, `leaseIdentityConflict`, `nextLeaseSequenceId`, `parcelClosingCostsCents` | rent win: adds lease + parcel + field; sale win: adds owned parcel + field | none | refuses `AUCTION_CLOSED`, `ALREADY_HELD`, below-reserve and outbid; records the lot as `won` | returns bid unit, reserve, engine quote, ignored price args, neighbour bids | rent win: no posting (rent later); sale win: `land` debit / `cash` credit | source-verified |

## Traced end to end

1. **Opening.** The canonical opening holds exactly one parcel, the 40-acre
   `home_place_40` starting lease (`src/farmbench/engine/scenario.ts#buildStartingState`).
   There are no owned parcels at day 1.
2. **Catalog universe.** `src/farmbench/catalog/data/parcels.json` has six
   parcels. Five are acquirable: `river_bottom_80` ($5,200/ac), `hill_quarter_160`
   ($3,400/ac), `irrigated_120` ($6,800/ac), `crp_ready_strip_35` ($1,800/ac) and
   `dads_place_240` ($7,900/ac), plus the `home_place_40` starting lease held at
   opening. The
   land-auction catalog lists rent lots for four of them and sale lots for
   `crp_ready_strip_35` (reserve $63,000) and `dads_place_240` (reserve
   $1,896,000). `auction_home_place_rent` targets the already-held starting
   parcel and is permanently unreachable (LAND-10).
3. **Purchase pricing.** `buy_land` takes the price from the catalog purchase
   price or, for a starting-lease buyout, the minimum catalog sale price
   (`startingLeaseBuyoutPricePerAcreCents`). Closing costs are 2 %
   (`PARCEL_CLOSING_COST_PCT`). A financed purchase floors the down payment at
   `parcelMinimumDownPaymentCents` (80 % max LTV), overrides a lower caller
   amount and echoes it, and records a `land-mortgage-<parcelId>` term loan at
   the FSA ownership rate with a 40-year-style maturity.
4. **Sale pricing.** `sell_land` ignores caller `salePriceCents` /
   `costBasisCents`, prices the parcel from `marketValueCents` when present
   (else catalog price + closing), revalues it 3 % per elapsed year up to ten
   years, nets 2 % closing, pays off the mortgage, and posts the gain to
   `other_income`. A growing annual stand blocks the sale; a failed or
   perennial stand does not.
5. **Auction.** `bid_on_land_auction` rejects a won/withdrawn lot, a closed
   window and an already-held parcel. For a rent lot it creates a fixed lease at
   the bid per acre. For a sale lot it requires cash for the bid plus closing,
   books the parcel at `min(catalog quote, cash paid)` and creates the field.
   Neighbour bids are deterministic (`neighbourAuctionBids`) and the agent must
   beat the top one.
6. **NAV.** `src/farmbench/engine/scoring.ts#landMarketValueCents` counts owned
   parcels at `marketValueCents` and throws if an owned parcel lacks one, so the
   buy/auction writers must stamp it (they do). Leased parcels contribute no
   land value; contracted remaining lease rent is a liability
   (`contractedLeaseRentCents`).

## Reachability arithmetic (source-derived)

| Path | Number | Consequence |
| --- | --- | --- |
| Starting cash / operating line | 10,000,000 / 5,000,000 cents | $100,000 cash and $50,000 line at standard difficulty. |
| Buyout of the starting 40 acres | min catalog price 180,000 c/ac × 40 + 2 % = 7,344,000 cents | Reachable with opening cash, leaving ~$26,560. |
| Buy `irrigated_120` cash | 680,000 × 120 = 81,600,000 + 2 % | Not reachable from opening cash; needs credit. |
| Minimum down on `irrigated_120` | 20 % of 83,232,000 = 16,646,400 cents | Reachable only with credit/line headroom beyond the opening $100k. |
| `dads_place_240` auction reserve | 189,600,000 cents cash at bid time | Not reachable without a prior credit disbursement. |

## Defects

- **LAND-03 (Medium)** — property tax is accrued only at `clock.day === 1` on
  acres owned that day (`src/farmbench/engine/property-tax.ts#applyPropertyTax`),
  so any parcel bought later in the year carries no tax within the horizon.
- **LAND-04 (Medium)** — land purchases bypass the lender capex/new-debt
  bookkeeping, and the auction purchase path records no tax basis
  (`src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction`); the
  sale path prices basis from catalog list price through
  `src/farmbench/engine/parcel-transfers.ts#parcelCostBasisCents` rather than
  the recorded paid basis.
- **LAND-05 (Medium)** — `buy_land`, `sell_land`, `bid_on_land_auction` and
  `lease_pasture` do not apply `hasLeaseBindingAuthority` although the other
  lease verbs do.
- **LAND-10 (Low)** — `auction_home_place_rent` can never settle because
  `home_place_40` is already held.

## Limits

No runtime probe. The arithmetic above is source-verified from catalog values
and constants; it does not prove what a dispatcher call returns.
