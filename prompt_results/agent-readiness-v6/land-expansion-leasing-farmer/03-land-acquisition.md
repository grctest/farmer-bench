# Stage 3 — Land acquisition

## Verdict

**Functional** (source-verified, current tree 2026-12-31) for the core buy/sell/auction mechanics. Engine-owned
pricing, closing costs, capital-gain handling, field materialisation, lien/stand
guards and duplicate-id rejection are present. Residual gaps owned by other stages:
LAND-03 (`terminate_lease` leak), LAND-05 (parcel lien guard unreachable).

## Evidence matrix

| Gate | Tool / action | Registration & schema | Availability | Handler → engine mutation | Persisted / invariant | Ledger / NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Sale listing & deadlines | `get_land_auctions` (`leases`, order 106) | `land-auctions.ts`, phase inherited `M/A/E` | always | `engineReserveCentsPerAcre`, `rentAuctionReserveCentsPerAcre`, `neighbourAuctionBids` | read-only | — | `engineReserveCentsPerAcre` | source-verified |
| Auction bidding | `bid_on_land_auction` (`leases`, order 107) | accepts `auctionId`, `bidCents`/`bidCentsPerAcre`, `dry_run`; ignores `priceCents`/`salePriceCents` | window `closes_day >= day >= opens_day` | `settleLeaseAuction` (rent) or cash purchase (sale) | `landAuctions.lots`, `land.parcels`, `fields`, `leases` | ledger `land` + `cash`; NAV `marketValueCents = min(catalogQuote, paid)` | `settleLeaseAuction` | source-verified |
| Direct purchase | `buy_land` (`leases`, order 29) | closed schema `{parcelId?, parcel_id?, financed, amountCents, dry_run}` with `anyOf` required aliases | parcel must be unheld, or starting-lease buyout | `parcelClosingCostsCents`, `parcelMinimumDownPaymentCents`, `issueTermLoan`-equivalent mortgage record | `land.parcels.tenure='owned'`, new `fields` row, `termLoans` | ledger `land`/`cash`/`term_loan`, `recordPurchaseBasis` | `parcelClosingCostsCents` | source-verified |
| Sale | `sell_land` (`leases`, order 29.2) | accepts `parcelId`, ignores `salePriceCents`/`costBasisCents` | must be owned; blocked by crop stand, work order, installed machine, lien | `parcelSaleQuoteCents`, `revaluedLandQuoteCents`, `parcelCapitalGainCents`, `parcelClosingCostsCents`; retires fields, leases, ponds, structures, enrollments, assets | deletes field-bound records, clears CRP, settles rent | ledger `land`/`cash`/`other_income`/`losses`/`term_loan`/`rent` | `parcelCapitalGainCents` | source-verified |
| Identity | — | `nextFieldId`, `nextLeaseSequenceId`, `leaseIdentityConflict` | — | `assertStateInvariants` unique-id sweep (`parcel`, `field`, `lease`, `leased parcel`) | `invariants.ts:1449` | — | `assertStateInvariants` | source-verified |

## Trace

1. **Engine reserve & competitor outcome**: `bid_on_land_auction` derives the
   reserve from `engineReserveCentsPerAcre` (rent bands via
   `rentAuctionReserveCentsPerAcre`; sale lots use the catalog reserve) and calls
   `settleLeaseAuction` with neighbour bids. A bid below reserve returns
   `AUCTION_BELOW_RESERVE` with `suggestedBidCents`; a losing bid returns
   `AUCTION_<reason>` with `topNeighbourBidCentsPerAcre`. A win writes a
   `landAuctions.lots` row with `status:'won'` and refuses repeat bids
   (`AUCTION_CLOSED`).
2. **Rent auction**: a rent win creates a lease via `createLeaseAgreement`
   (`source:'auction'`), appends a leased parcel and a plantable field, and books
   the first installment once via `postLedgerEntry` with on-key
   `settlement:lease-auction-first:${leaseId}:${yearIndex}` (cash portion + payable
   portion). This is needed because the auction window (days 250–265) follows both
   canonical installment days.
3. **Sale auction / `buy_land`**: price comes from the catalog
   (`purchase_price_cents_per_acre`), closing costs from `parcelClosingCostsCents`
   (2% quote), and the mortgage from `LAND_MORTGAGE_ANNUAL_INTEREST_BPS` with the
   80% LTV floor (`parcelMinimumDownPaymentCents`). NAV marks the parcel at
   `min(parcelSaleQuoteCents, totalCents)` for auction lots / `revaluedLandQuoteCents`
   for direct buys so a discounted reserve cannot mint NAV.
4. **`sell_land`**: ignores caller price/basis, computes `capitalGainCents` /
   `capitalLossCents` from `parcelCapitalGainCents`, nets outstanding lease rent
   and mortgage payoff (`landMortgageLoans`, `paidLoanIds`) from cash proceeds,
   refuses when a growing stand (`standBlocksLandSale`), a work order/machine
   (`parcelEncumbrances`) or a lien (`lienSaleGuard`) blocks sale.
5. **Field materialisation**: `nextFieldId` issues a unique id; the new field gets
   soil from `createSoil(soilTextureForClass(...))` and `trafficable: true`.
   `assertStateInvariants` rejects duplicate parcel/field/lease/leased-parcel ids.

## Gaps

- **LAND-05 (Low)**: `sell_land`'s `lienSaleGuard(applications, parcelId)` can only
  return `SALE_REQUIRES_LIEN_RELEASE` if the parcel id was pledged, but
  `pledge_collateral` resolves only machines, structures and inventory lots. The
  guard is dead for land; real land debt is handled by `landMortgageLoans`.
- **Auction rent timing**: a rent-auction lease pays only the first (day 1)
  installment at settlement; the day 215 installment was already past. This is
  deliberate (`F52R-1` comment) but means a day-250 lease pays half the annual cash
  rent for that lease year.
- Runtime probe: not performed.

> Implementation status (2026-12-31): every finding raised in this stage is remediated and verified. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).
