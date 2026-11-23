# Findings and fixes — land-auction farmer

Severity-ranked findings from a source-verified audit of the land-auction value loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher registration, alias/required-arg normalization, catalog lots, lot expiry, lease-rent collection and land NAV were checked too. One fixed-seed probe was attempted and **succeeded** (`scripted_farm_year --seed 1`, 1460 ticks, NAV 21,374,167, profit +240,167, hash `b5ec822f…74245`, matching `docs/reference/scripted-year-baseline.json`); the anticipated `EIO reading ...` did not recur, so no probe result is fabricated. No live model provider was invoked. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Soil/commodity reserve is computed then discarded; flat catalog rent/reserve gates clearing. | 1, 3, 7 |
| F-02 | **High** | Caller-supplied bid is authoritative and paid; no engine-quote rejection exists. | 5, 6 |
| F-03 | Medium-High | Neighbour bids are deterministic from neighbour id (not the run seed) and invisible before bidding. | 1, 4 |
| F-04 | Medium-High | `buildObservation` surfaces no auction, reserve or neighbour-bid opportunity. | 1, 2 |
| F-05 | Medium | Auction sale skips closing costs and has no buyer-standing effect; rent is duplicated across two tools. | 5 |
| F-06 | **High** | No runtime driver or scenario calls auction tools; committed baseline records no auction value. | 8 |
| F-07 | Low | Below-reserve failure is correct but the losing lot is not recorded for later observation. | 7 |
| F-08 | Info (works) | Auction tools are registered, phase-gated, schema-exposed and settle real cash/land/lease/field state. | 2, 5, 7 |
| F-09 | Info (works) | Fixed-seed probe reproduced the committed baseline; anticipated EIO probe limitation did not occur. | 8 |

---

## F-01 — Critical — soil/commodity reserve computed then discarded

- **Evidence:** `leaseAuctionReserveCentsPerAcre` (`src/farmbench/engine/lease-engine.ts:587-609`, cap rate/multipliers `:535-545`) is called in production only at `src/farmbench/tools/registry/land-auctions.ts:230-242`. The reserve at `:255-262` prefers `definition.rent_cents_per_acre` / `definition.reserve_price_cents`, and both catalog lots have them (`src/farmbench/catalog/data/land-auctions/auctions.json:10,21`), so the computed value is used only as a default bid (`:243-251`), never as the gate passed to `settleLeaseAuction` (`:269-275`). For `hill_quarter_160` (soil C, 340,000¢/acre; `parcels.json:30-37`) the helper yields ≈8,922¢/acre at cycle 1 versus the flat 28,000¢/acre gate. Tests only check helper sensitivity (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts:49-78`). [[lat.md/land-water#Leases]]
- **Effect:** the persona's entire valuation edge is advisory noise. An agent that correctly derives a soil/cycle reserve will bid ≈8,922¢/acre, fail `BELOW_RESERVE` against the 28,000¢/acre catalog floor, and never win; soil class never reaches clearing at all.
- **Fix:** make the helper authoritative in `bid_on_land_auction` (`land-auctions.ts:233-262`) for rent/renewal lots and remove the `rent_cents_per_acre` short-circuit; reconcile the catalog's hard-coded 28,000¢/acre and 6,300,000¢ with the formula; return the derived reserve from `get_land_auctions` (`:137-162`); add a dispatcher-level test tying live reserve to soil and cycle.

## F-02 — High — caller price authoritative, not rejected

- **Evidence:** `bidCents` is read from the caller at `src/farmbench/tools/registry/land-auctions.ts:243-251` and becomes the paid price: `annualRentCentsPerAcre: bidCents` (`:329`) and `priceCents = Math.round(bidCents)` (`:382`). `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:128-139` bids 100,000¢/acre against the 28,000¢/acre reserve and asserts `annualRentCents === 100_000 × 160`; the sale test at `:168-179` bids 7,000,000¢ against 6,300,000¢. No `engineQuoteCents`/quote-id field exists in `get_land_auctions` (`:117-162`). [[lat.md/agent-readiness#Sales and valuation prompts]]
- **Effect:** the brief's "engine quote authoritative, caller price rejected" property does not hold. A caller can overpay at will, and `marketValueCents` is set from that caller bid (`:423`), which feeds NAV (`src/farmbench/engine/scoring.ts:744-755`).
- **Fix:** document first-price explicitly if intended; otherwise publish an `engineQuoteCentsPerAcre` from `leaseAuctionReserveCentsPerAcre`, accept only that quote or a capped bid, reject raw prices with a dedicated code, and derive `marketValueCents` from catalog purchase price × acres (`land-auctions.ts:418-424`).

## F-03 — Medium-High — neighbour bids deterministic but seed-independent and invisible

- **Evidence:** `neighbourAuctionBids` (`src/farmbench/engine/lease-engine.ts:638-687`) uses `stableUnitInterval(neighbour.id)` (`:625-632,665`), so bids are identical across seeds; its only production caller is `settleLeaseAuction` (`:718-725`). The read tool never calls it (`src/farmbench/tools/registry/land-auctions.ts:101-162`), and neighbourhood standing is fixed from catalog at `src/farmbench/engine/scenario.ts:452-465`. Tests assert only repeatability (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts:80-108`). [[lat.md/simulation#Determinism]]
- **Effect:** the agent cannot size a sealed bid before submitting, and a strategy tuned on seed 1 transfers unchanged to every seed — not the seed-addressed competition the persona assumes.
- **Fix:** add `projectedNeighbourBids` (plus `topNeighbourId`/`topNeighbourBidCentsPerAcre`) to `get_land_auctions` using the same inputs as `:263-275`; if seed-dependent competition is wanted, derive appetite from a seed-addressed RNG stream; add a test that projected bids equal the clearing bids.

## F-04 — Medium-High — orientation has no auction opportunity

- **Evidence:** `src/farmbench/engine/observe.ts` contains zero occurrences of `auction` or `bid`; opportunities are sliced from `visibleProfitOpportunities` at `:36,1972-1979` and no auction entry exists in `src/farmbench/engine/profit-opportunities.ts` (only a lease-enrollment item at `:200`). Neighbours appear only as generic externalities at `observe.ts:924-930`; alerts are assembled at `:1610,2097`. [[lat.md/tools#Observations]]
- **Effect:** an agent guided by `get_observation` never learns that a 15-day auction window is open, cannot discover the reserve, and has no `enablingTool` to act on.
- **Fix:** add an auction alert/opportunity source to `buildObservation` with `tool: 'bid_on_land_auction'`, lot id, open/close days, derived reserve and `requires: ['get_land_auctions']`.

## F-05 — Medium — closing costs, standing and rent-rule duplication

- **Evidence:** the sale branch posts only land debit/cash credit (`src/farmbench/tools/registry/land-auctions.ts:382-451`); `parcelClosingCostsCents` (`src/farmbench/engine/parcel-transfers.ts:28`) is called only by `buy_land` (`src/farmbench/tools/registry/leases.ts:214`). The bid tool never calls `adjustReputation` (contrast `:520-533,562-568`). A second rent path `negotiate_lease` (`src/farmbench/tools/registry/community.ts:524-533,559-562`) uses landlord score instead of `renegotiateLeaseRent` (`land-auctions.ts:492-505`). [[lat.md/land-water#Parcels and ownership]]
- **Effect:** auction acquisition is cheaper than direct purchase, wins do not move buyer/landlord standing, and the same lease can get different rent outcomes depending on which tool the agent chooses.
- **Fix:** post closing costs in the auction sale branch, update reputation on a win, and converge both renegotiation tools on `renegotiateLeaseRent` or clearly label them as distinct products.

## F-06 — High — no runtime auction exercise or evidence

- **Evidence:** no `get_land_auctions` / `bid_on_land_auction` invocation exists under `src/farmbench/runner/**`; the only callers are `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:121,128,168`. The successful seed-1 probe reported `land: 0`, `receivables: 0`, one sold crop lot, NAV 21,374,167 — matching `docs/reference/scripted-year-baseline.json:15-24`, which stores no auction fields. [[lat.md/validity-evidence#Baselines]]
- **Effect:** there is no runtime evidence that auction value lands in cash, land NAV, lease count or standing; the profitable baseline is a crop/livestock result and cannot validate this persona.
- **Fix:** add a `land_auction` driver branch at days 125/255, extend the baseline JSON and `scripts/check-reference-year.ts` with auction cash/NAV/lease deltas, and publish a reserve-strategy counterfactual through `src/farmbench/validity/evidence.ts#buildValidityEvidence`.

## F-07 — Low — below-reserve loss is not persisted

- **Evidence:** the `!auction.won` branch (`src/farmbench/tools/registry/land-auctions.ts:297-315`) returns `AUCTION_BELOW_RESERVE` / `AUCTION_OUTBID` with auction data but writes only `lastAuctionYearIndex`/`lastAuctionDay`; no lot record is appended, so `get_land_auctions` still synthesizes the lot from its window (`:129-162`). The gate itself is correct (`src/farmbench/engine/lease-engine.ts:733-759`; test `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:101-108`). [[lat.md/tool-domains#Result codes]]
- **Effect:** the agent cannot confirm a failed attempt after the invoke boundary, and there is no `suggestedBidCentsPerAcre` to enable a one-step retry.
- **Fix:** append a `lost` lot record with the reason, include a clamped suggested bid in the rejection data, and assert no land/lease/cash mutation in a dispatcher test.

## F-08 — Info (verified working, no fix required)

- Tools are registered once and reachable: `src/farmbench/tools/registry.ts:53,179`; `landAuctionsToolEntries` at `src/farmbench/tools/registry/land-auctions.ts:88-97,169-174,458-462`; fallback schemas expose `auctionId`/`bidCents`/`bidCentsPerAcre` (`input-schema-fallbacks.json`, key `bid_on_land_auction`; loader `input-schema-fallbacks.ts:11-13,389-396`). [[lat.md/tool-domains#Schema fallbacks]]
- `settleLeaseAuction` really gates `WON`/`BELOW_RESERVE`/`OUTBID` (`src/farmbench/engine/lease-engine.ts:705-770`); a rent win adds lease + leased parcel + field (`land-auctions.ts:325-379`), a sale win posts a balanced ledger entry and debits cash (`:382-451`), land value reaches NAV (`src/farmbench/engine/scoring.ts:744-755`), and auction-created lease rent is collected on days 1/215 (`src/farmbench/engine/finance/obligations-night.ts:280-309`).
- Below-reserve bids fail without land/lease/cash mutation (`land-auctions.ts:297-315`), and expired unbid lots close once with a notice (`src/farmbench/engine/financial-lifecycle.ts:315-329`).

## F-09 — Info (works) — fixed-seed probe reproduced; anticipated EIO did not occur

- The brief warned that `bun` fails with `EIO reading .../src/farmbench/core/rng.ts` and that the 9p mount is flaky. One probe attempt with `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` instead **completed** (exit 0, 1460 ticks, `finalHash b5ec822f…74245`, NAV 21,374,167, profit 240,167), matching `docs/reference/scripted-year-baseline.json:15-24`. Runtime unreproducibility is therefore **not** recorded as a limitation here; the result is recorded exactly as observed and no probe outcome was fabricated. [[lat.md/validity-evidence#Baselines]]
- This probe is a driver probe, not a dispatcher probe of auction tools; it contains no auction activity (F-06). No live model provider was used.

## Recommended fix order

1. **F-01** — make the soil/commodity reserve authoritative and reconcile the catalog's hard-coded rent/reserve; without this the persona has no edge.
2. **F-02** — decide and enforce the caller-price policy (quote id or documented first-price) and stop deriving land basis from the caller's bid.
3. **F-03, F-04** — publish projected neighbour bids and an auction opportunity through the read/observation surface so an agent can bid informed.
4. **F-06** — wire auctions into a fixed-seed driver and extend the committed baseline so settlement is runtime-verifiable, then publish a counterfactual.
5. **F-05, F-07** — close the closing-cost/standing/rent-rule inconsistencies and persist losing-bid outcomes with a suggested retry.
6. **F-08, F-09** — keep the verified wiring and the reproducible seed-1 probe as regression guards; re-run the probe after steps 1–5 and replace the "no runtime auction evidence" statement in stage 8.
