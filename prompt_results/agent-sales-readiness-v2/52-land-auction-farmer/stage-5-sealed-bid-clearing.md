# Stage 5 - Sealed-bid clearing and settlement

Question: does `settleLeaseAuction` clear the winning bid, post it to cash and change the lease/parcel state?

Status: **sale works; rent mutates state but posts no cash in-horizon.**

## What the docs say

- `lat.md/land-water.md` (Parcels and ownership): buys close at market value plus closing through `buy_land`/`sell_land`; ownership changes flow through land auctions.
- `lat.md/land-water.md` (Leases): the public `bid_on_land_auction` replaces the internal `settleLeaseAuction` helper.
- `lat.md/finance.md` (Night settlement): lease rent settles in the Night chain.

## What the code does

`settleLeaseAuction` (`lease-engine.ts:909-974`) is a **first-price sealed bid**:

- `won` iff `agentBid >= reserve` and `agentBid >= topNeighbourBid`.
- `clearingBidCentsPerAcre = max(agentBid, topNeighbourBid)` is a display value. When the agent wins, it equals the agent's bid, so the settled price is exactly the agent's bid - there is no second-price or flat-price clearing. (This refutes the "flat price" suspicion in the prompt.)
- The tool performs its own reserve precheck (`land-auctions.ts:404-422`), so the helper's `BELOW_RESERVE` branch is unreachable through the tool.

### Sale branch (`land-auctions.ts:575-668`)

1. `priceCents = round(bidCents)`; `closingCostsCents = parcelClosingCostsCents(priceCents)`; total checked against `state.finance.cashCents` (`:575-588`).
2. `marketValueCents = min(parcelSaleQuoteCents, totalCents)`, so a discounted reserve cannot mint NAV (`:589-600`).
3. `postLedgerEntry` debits `land`, credits `cash`; `finance.cashCents` is recomputed from the ledger (`:601-613`).
4. Adds an owned `LandParcelState` with `marketValueCents`, adds a field, records the lot `won` (`:615-646`).

This is a real cash + NAV settlement.

### Rent/renewal branch (`land-auctions.ts:494-572`)

1. `nextLeaseSequenceId`, `leaseIdentityConflict`, then `createLeaseAgreement({ annualRentCentsPerAcre: bidCents, structure: 'fixed', parcelId, source: 'auction' })`.
2. Adds a `leased` parcel carrying `annualRentCents`, adds a field, records the lot `won`.
3. **No ledger posting, no cash check, no `clampLeaseRentPerAcreCents`, no integer rounding of the bid.**
4. The lease carries no `landlordId`, unlike every lease made by `create_lease` (`leases.ts:471-479`), so landlord standing resolves to the generic `COUNTERPARTY.landlord` key (`reputation.ts:161-178`).

## Value flow over 365 days

- Rent charges only on days 1 and 215 (`lease-engine.ts:41`; `obligations-night.ts:393-499`). The rent auctions open day 250 and close day 265. A win therefore owes no rent before the run ends.
- NAV's rent liability counts only installments whose due day is still ahead (`scoring.ts:1523-1546`, folded into obligations at `:1582`). On day 250 both days are past, so the liability is zero. Probe 2: `remainingContractedLeaseRentCents(agreement, 250, [true, true]) = 0` (vs. `713,760` at day 214 with the second unpaid).
- `terminate_lease` (`leases.ts:2028-2115`) sets `terminated: true` but keeps both the parcel and the field, and stops future rent. So a rent win followed by termination leaves a free field with no rent obligation.

### Probe (seed 1, day 1)

`create_lease hill_quarter_160` posted `annualRentCents: 3,920,000` at `24,500 c/ac` (band-clamped). The auction path for the same lot gates at `8,922 c/ac` with no clamp.

## What works

- Sale wins: real balanced ledger posting, real parcel and field, NAV capped at market.
- Rent wins: real lease/parcel/field records and a persisted `won` lot; the lease is visible to `get_lease_status` and the Night rent sweep.

## What is broken or missing for an AI agent

- **No in-year settlement for rent wins** (High): no cash, no receivable, no NAV, no standing. The mechanic is cosmetic in a 365-day run except through unrelated seams.
- **Unbounded, unrounded rent bid** (Medium): a fractional `bidCentsPerAcre` can make `acres * bid` non-integer, throwing `RangeError` from `createLeaseAgreement` (`lease-engine.ts:256-260`), classified `HARNESS_ERROR` (`tool-codes.ts:1017-1030`). A fractional bid that still yields an integer annual rent persists `currentBidCents: auction.clearingBidCentsPerAcre` (`land-auctions.ts:442`), which the invariant requires to be a safe integer (`invariants-sensing-marketing-water.ts:473-476`) and can fail the next Night close.
- **Rent band bypass** (Medium): the auction can clear below the published Story County cash-rent floor because it never calls `clampLeaseRentPerAcreCents`.
- **`auction_home_place_rent` is permanently blocked** (Medium): `home_place_40` is the starting lease parcel in `state.land.parcels` (`scenario.ts:576-584`), and the handler rejects any held parcel with `ALREADY_HELD` (`land-auctions.ts:352-358`).
- **No purchase basis on sale wins** (Low): `buy_land` calls `recordPurchaseBasis` (`leases.ts:921-925`); the auction does not, so `parcelCostBasisCents` falls back to the capped market value (`parcel-transfers.ts:110-133`).
- **Sale auctions are dominated by `buy_land`** (Low): the same parcel is available in the same phase at exactly `purchase_price x acres + closing` with financing (`leases.ts:767-925`), while the auction requires beating the deterministic neighbour ladder (probe 3: ~10.5% above catalog) and is cash-only.

## Fix

1. Give a rent/renewal win a settlement that lands this year: charge the rent for the remaining term at the win (or book the full term's rent as an obligation), so cash and NAV move.
2. Round and bound the rent bid (`Math.round`, `Number.isSafeInteger`, `1..LEASE_RENT_PER_ACRE_BAND_CENTS.max`) and reject with `VALIDATION_ERROR` before any state write.
3. Call `clampLeaseRentPerAcreCents` on the rent reserve/bid so direct and auction rent agree.
4. Stamp `landlordId` on the lease from the parcel or named landlord.
5. Skip or repurpose the `home_place_40` rent lot; it can never be bid.
6. Record purchase basis on the sale path and consider financing parity with `buy_land`.
