# Stage 5 — Sealed-bid clearing

## Scope

`settleLeaseAuction`: is the winning bid posted to cash and the lease/parcel
state changed?

## Source chain

- `settleLeaseAuction` (`src/farmbench/engine/lease-engine.ts`, line 928) is
  called only from `bid_on_land_auction` (`registry/land-auctions.ts` line 497).
  It validates the bid is a safe integer, recomputes neighbour bids, and returns
  `WON` only when `agentBid >= reserve` and `agentBid >= topNeighbourBid`.
- Rent win path (`land-auctions.ts` lines ~520–700): `createLeaseAgreement`
  (source `auction`), pushes the lease/parcel/field, and posts the **first**
  installment (`lease.installments[0]`) with a `onceKey`
  `settlement:lease-auction-first:<leaseId>:<year>`, splitting cash vs
  `accounts_payable` when cash is short.
- Sale win path (`land-auctions.ts` lines ~714–830): `parcelClosingCostsCents`
  (2%), cash check, ledger debit `land` / credit `cash`, new parcel
  `tenure: 'owned'` with `marketValueCents = min(catalogQuote, totalCents)`,
  new field.
- The lot record is appended to `state.landAuctions.lots` with status `won` and
  `currentBidder: 'farmer'`; a repeat bid returns `AUCTION_CLOSED`.

## Runtime evidence (seed 1)

Probe: `probes/probe-clearing-settlement.seed1.ts` (rent at day 255, sale at
day 125) and `probes/probe-postwin.seed1.ts` (3-day persistence).

### Rent win — `auction_hill_quarter_rent`, bid 27,000 c/ac

| Field | Before | After |
|---|---|---|
| Cash | 10,000,000 | 7,840,000 |
| Parcels | 1 | 2 (`hill_quarter_160`, `tenure: "leased"`) |
| Fields | 1 | 2 (`F-002`) |
| Leases | 1 | 2 (`LEASE-1`, `source: "auction"`) |
| NAV total | 22,245,700 | 19,568,367 |
| `rent` ledger balance | 0 | 2,160,000 |
| `accounts_payable` | 0 | 0 (cash covered it) |

Response: `firstInstallmentCents 2160000`, `annualRentCents 4320000`,
`installmentDays [1, 215]`, `clearingBidCentsPerAcre 27000`,
`topNeighbourBidCentsPerAcre 26563`, `bidSource "first_price_sealed_bid"`.

Cash-starved variant (ledger cash drained to 1,000,000): `cashPortionCents
1000000`, `payablePortionCents 1160000`, cash after 0, `accounts_payable
1,160,000`. The payable branch is real.

3 days later (probe `probe-postwin`): lease and field persist, `rent` balance
is still 2,160,000 (first installment charged once), the lot stays `won`.
Cash moves 7,840,000 → 7,749,050 over 3 days from ordinary daily costs, not
from a duplicate rent posting.

### Sale win — `auction_crp_ready_sale`, bid 6,963,040

| Field | Value |
|---|---|
| Top neighbour bid (total) | 6,963,037 |
| Price | 6,963,040 |
| Closing costs (2%) | 139,261 |
| Total cash paid | 7,102,301 |
| Cash after | 2,897,699 |
| `marketValueCents` booked | 6,426,000 (= min(catalog quote, total)) |
| Parcel | `crp_ready_strip_35`, `owned`, 35 ac |
| NAV `land` delta | +6,426,000; NAV total 22,191,700 → 21,393,452 |

## What works

- Clearing is live, deterministic and reaches cash/ledger/NAV: the rent path
  posts the first installment once, creates lease/parcel/field, and carries an
  `accounts_payable` balance when cash is short. The sale path pays cash +
  closing costs and books an owned parcel with a capped mark (no NAV mint).
- A repeat bid is refused (`AUCTION_CLOSED`, status `won`).
- `get_lease_status` shows the new auction lease after the win.

## What is broken or missing for an AI agent

- **Medium — the sale lot cannot be won at its reserve.** The top neighbour bid
  (6,963,037) exceeds the catalog reserve (6,300,000) by ~10.5%, so the winning
  bid is 10.5% above reserve and 8.4% above the booked market value
  (6,963,040 vs 6,426,000). Every sale-lot win destroys ~676k of NAV on the
  day. The agent can see this only by comparing the catalog quote by hand.
- **Low — the rent-win NAV drops immediately** (22,245,700 → 19,568,367): cash
  −2,160,000, plus −517,333 in `environmentalQuality` from the new field's soil
  sufficiency factors. The lease obligations and the new parcel's value are not
  separately shown in the observation, so the trade-off is opaque.
- **Low — `clearingBidCentsPerAcre`/`reserveCentsPerAcre` are totals for sale
  lots.** `settleLeaseAuction` is called with total cents (`agentBidCentsPerAcre:
  bidCents`), so the response's `clearingBidCentsPerAcre: 6963040` is not a
  per-acre number, and the `currentBidCents` stored on the lot is also a total.
- **Low — `leaseRentLiability` NAV stays 0 after the rent win** even though the
  second installment (2,160,000) is still owed; the liability is not accrued in
  the NAV breakdown.

## How to fix

- Cap neighbour bids on sale lots at the catalog market value (or at least
  surface `winAtCentsPerAcre` and `bookCents` side by side on the listing) so a
  sale win is not a guaranteed NAV write-down.
- Rename the unit-bearing response fields (add `bidUnit`/`clearingBidCents`
  and keep `clearingBidCentsPerAcre` only for rent) or pass the unit into
  `settleLeaseAuction`.
- Accrue the unpaid lease installment (`leaseRentLiability`) at win time so NAV
  reflects the obligation.

