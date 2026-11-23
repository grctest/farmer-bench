# Stage 6 — Caller price

The brief expects the engine-derived quote to be authoritative and a caller-supplied price to be rejected. For land auctions that expectation fails: `bidCents` is taken directly from the caller, is used as the paid price on a win, and the committed test asserts exactly that. The engine-derived number is a *reserve floor*, not an authoritative quote, and it is the catalog's flat floor rather than the soil/cycle value (stage 3).

## What works

- The tool reads the bid through `numberArg(input, 'bidCents', numberArg(input, 'bidCentsPerAcre', numberArg(input, 'bid', calibratedReservePerAcre ?? 0)))` (`src/farmbench/tools/registry/land-auctions.ts:243-251`), so aliases work and an omitted bid falls back to the computed reserve. Non-finite or non-positive bids are rejected with `VALIDATION_ERROR` (`:252-254`).
- A caller bid below the reserve is rejected by `settleLeaseAuction` (`src/farmbench/engine/lease-engine.ts:733-744`), so there is a hard price floor at the catalog reserve; this is the only engine-authoritative price check (see stage 7).
- A sale bid that exceeds available cash is rejected with `INSUFFICIENT_FUNDS` before any ledger write (`land-auctions.ts:382-392`), so a caller cannot mint land without funding it.

## What is broken or missing for an AI agent

- **F-02 — caller price is authoritative, not rejected.** The winning price is `bidCents`: rent stores `annualRentCentsPerAcre: bidCents` (`land-auctions.ts:329`) and sale uses `priceCents = Math.round(bidCents)` (`:382`). The test `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:128-139` bids 100,000¢/acre against the 28,000¢/acre catalog reserve and asserts `annualRentCents === 100_000 × 160`, i.e. the caller's price wins. The sale test at `:168-179` likewise bids 7,000,000¢ against a 6,300,000¢ reserve. [[lat.md/agent-readiness#Sales and valuation prompts]]
- **No quote id or authoritative price field exists.** There is no `engineQuoteCents`, no `quotedPriceCents`, and no tool that returns a price the mutation would be forced to honour; `get_land_auctions` publishes only catalog reserve/rent (`land-auctions.ts:117-134`). An agent therefore has nothing to submit *instead of* a raw price.
- **A high caller bid can inflate the recorded land asset.** `marketValueCents: priceCents` is set from the caller's bid (`land-auctions.ts:423`), and `landMarketValueCents` feeds NAV (`src/farmbench/engine/scoring.ts:744-755`). Cash is debited the same amount so NAV is neutral at purchase, but the land basis is caller-chosen rather than catalog-derived, which affects later capital-gain and land-value reporting in [[lat.md/land-water#Parcels and ownership]].

## How to fix

1. Decide and document the policy. If first-price sealed bidding is intended, state that the caller's bid *is* the price and that the engine quote is a floor; update the tool description and this expectation accordingly.
2. If engine-authoritative pricing is intended, have `get_land_auctions` return an `engineQuoteCentsPerAcre` computed by `leaseAuctionReserveCentsPerAcre`, make `bid_on_land_auction` accept either that quote id or a bid that clears it, and reject raw caller prices above a published cap with a dedicated code (e.g. `PRICE_ABOVE_QUOTE`).
3. Set `marketValueCents` from the catalog parcel purchase price × acres, not from the caller's bid (`land-auctions.ts:418-424`), so NAV land basis is engine-derived.
4. Add a dispatcher test asserting a deliberately inflated caller price is rejected or capped, and that a below-quote bid returns the documented rejection code with no state mutation.

## Evidence

Source-verified: `src/farmbench/tools/registry/land-auctions.ts:243-254,269-275,329,382-392,418-424`; `src/farmbench/engine/lease-engine.ts:552-609,705-744`; `src/farmbench/engine/scoring.ts:744-755`; `src/farmbench/catalog/data/land-auctions/auctions.json:10,21`; `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:128-180`. No live model provider used; no fixed-seed probe dispatched a caller-price bid.
