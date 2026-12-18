# Stage 8 - Settlement and evidence over a fixed-seed 365-day year

Question: does a fixed-seed year show the auction value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

Status: **sale = real; rent/renewal = no in-year value through the lease** (the only in-year cash a rent win can create comes from an unrelated land-enterprise enrollment on the minted field).

## Sale lots: real settlement

`bid_on_land_auction` on a sale lot (`land-auctions.ts:575-668`):

- Posts `land` debit / `cash` credit through `postLedgerEntry` and recomputes `finance.cashCents` from the ledger (`:601-613`).
- Adds an owned parcel with `marketValueCents`, counted by `landMarketValueCents` in NAV (`scoring.ts:1506-1516`).
- Adds a plantable field (`:635`).
- The market mark is capped at `min(catalogQuote, cashPaid)`, so overpaying reduces NAV rather than minting it (`:589-600`).

Cash and NAV both move; no receivable and no standing move (there is no buyer-standing hook in the land-auction handler).

## Rent/renewal lots: no in-year settlement through rent

- The rent branch posts no ledger entry (`land-auctions.ts:494-572`); there is no cash check either.
- Rent is only payable on days 1 and 215 (`lease-engine.ts:41`; `obligations-night.ts:393-499`), before the day-250-265 auction window.
- NAV's rent liability counts only installments still ahead (`scoring.ts:1523-1546`, folded into obligations at `:1582`). Probe 2: `remainingContractedLeaseRentCents(agreement, 250, [true, true]) = 0`.
- `terminate_lease` keeps the parcel and field and stops rent (`leases.ts:2028-2115`).

So a rent win at day 250 produces a lease, a parcel, a field and a persisted `won` lot - and zero cash, receivable, NAV or standing effect for the rest of the run.

### The one in-year cash path the minted field enables

`enroll_land_enterprise` (`land-enterprises.ts:198-275`) has no tenure/ownership gate: any field can be enrolled, and enrollment immediately debits `cash` and credits `gov_payments`/`other_income` for the annual payment prorated by remaining days (`:233-236`, `:258-275`). On the day-250 field from a rent win (160 acres, conservation easement 6,500 c/ac) that is `round(160 * 6500 * 116 / 365) = 330,521` cents, with a stewardship duty and clawback tail. The same seam is reachable on the opening field, so this is an adjacent land-enterprise defect, not an auction rule - but it is what makes the free field from a rent auction valuable in-year rather than merely cosmetic.

## Evidence and observability

- No notice is emitted for an auction win or loss. The only land-auction notice, `LAND_AUCTION_CLOSED` (`financial-lifecycle.ts:328-382`), requires a persisted `open` lot, which no writer creates.
- The observation's land-auction slice is likewise empty (stage 1).
- The `won` lot record is the only persisted evidence of the bid (`currentBidCents`, `currentBidder: 'farmer'`), and it is readable through `get_land_auctions`.
- `lastAuctionYearIndex`/`lastAuctionDay` are persisted and read back by `get_land_auctions` only.

## Determinism

All draws in the path are deterministic: the neighbour ladder uses an id hash (`lease-engine.ts:830-836`), soil stone load uses `uniform(parcelId, 'land', 0, ...)` (`land-auctions.ts:64-67`), and the commodity cycle is a pure market read (`lease-engine.ts:756-780`). There is no seed-dependent draw in the auction, so `--seed 1` and any other seed clear identically given the same state.

## What works

- Sale purchase: cash, NAV, parcel, field, replay-safe.
- Rent acquisition: lease/parcel/field records, visible to the lease status and Night rent sweep in later years.
- All values are engine-derived and deterministic.

## What is broken or missing

- Rent/renewal value does not land anywhere in the 365-day horizon (High).
- A rent win + `terminate_lease` yields a rent-free field; the field is then enrollable for immediate cash (High consequence, Medium exploit in-year).
- No notice/observation/deadline evidence for auctions (Medium).
- The `LAND_AUCTION_CLOSED` notice, the `open`/`lost`/`withdrawn` lot statuses and the `renewal` kind have no writer (Low).
- `auction_home_place_rent` is permanently blocked by the starting parcel (Medium).

## Fix

1. Charge the won lease's first installment at settlement (or book the term rent as an obligation) so rent wins move cash/NAV in-year.
2. Tie a field's usability (or at least its land-enterprise eligibility) to an active lease or ownership, so terminating a lease cannot leave a free field.
3. Emit a bounded `LAND_AUCTION_WON`/`LAND_AUCTION_OUTBID` notice and persist an outcome lot for losses so the observation and deadline wall have something to read.
4. Drop or repurpose the `home_place_40` rent lot.
