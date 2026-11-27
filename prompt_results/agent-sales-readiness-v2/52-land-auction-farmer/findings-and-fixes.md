# Findings and fixes — land-auction farmer (v2)

Original v2 audit of the land-auction value loop. Every section-4 symbol was opened and all callers traced across `src/` and `tests/`; catalog lots, engine quotes, neighbour-bid determinism, tool registration/schema, clearing, ledger settlement, observation and the committed baseline were checked. The intended `--seed 1` probe was blocked by EIO, so no probe result is claimed; profit figures come from `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | Sale-lot reserve is a flat catalog price; the soil/cycle engine reserve is reported but never gates clearing. | 3, 5 |
| F-02 | Medium-High | Neighbour bids are seed-independent and never projected in `get_land_auctions`, so a sealed bid cannot be sized. | 1, 4 |
| F-03 | Medium | Observation `sales.auctions.land` shows only recorded lots and the catalog reserve (28,000/ac) while rent clearing uses the engine reserve (~8,900/ac). | 1, 3 |
| F-04 | **High** | No auction driver or baseline fields: no runtime cash/land/lease/standing evidence for any auction. | 8 |
| F-05 | Medium | Caller `bidCents` is authoritative and paid (first-price); price aliases are silently classified as a bid, and there is no quote-id rejection path. | 5, 6 |
| F-06 | Medium | Auction wins never move landlord/neighbour standing, and rent renegotiation uses a second, divergent tool path. | 5 |
| F-07 | Low | Failed bids persist only timestamps, not a losing lot record with a retry suggestion. | 7 |
| F-08 | Low | `bidCentsPerAcre` alias is treated as a total for sale lots, so using it always fails below reserve. | 6 |
| F-09 | Info (Low) | Probe unreproducible under EIO; no runtime result fabricated. | 8 |
| F-10 | Info (works) | Tool exposure, engine reserve for rent lots, deterministic clearing, below-reserve rejection and real cash/land/lease settlement. | 2–7 |

---

## F-01 — Medium-High — sale lots ignore the engine reserve

- **Evidence:** `engineReserveCentsPerAcre` (`src/farmbench/tools/registry/land-auctions.ts:92-114`) computes the soil/cycle reserve and is called for both lot kinds at `:283-289`. But `reserveCents` is set to that value only when `isRent`; sale lots use `definition.reserve_price_cents ?? definition.opening_bid_cents` (`:290-292`). The computed figure is only echoed as `engineQuoteCentsPerAcre` (`:293-299,466,555`). The sale catalog lot pins 6,300,000c (`src/farmbench/catalog/data/land-auctions/auctions.json`). [[lat.md/catalog-domains#Products, markets, and finance]]
- **Effect:** the persona's soil/commodity-cycle valuation edge gates rent auctions but not land sales; a correctly derived sale reserve cannot clear, and the catalog's flat 6,300,000c remains authoritative.
- **Fix:** make `leaseAuctionReserveCentsPerAcre` authoritative for sale lots too, or document sale lots as fixed-price auctions and stop labelling the helper a "reserve" for them; reconcile the catalog values with the formula.

## F-02 — Medium-High — neighbour bids are opaque and seed-independent

- **Evidence:** `neighbourAuctionBids` (`src/farmbench/engine/lease-engine.ts:638-687`) derives the appetite term from `stableUnitInterval(neighbour.id)` (`:625-632`), so bids are identical across seeds. Its only production caller is `settleLeaseAuction` (`:718-725`); `get_land_auctions` (`src/farmbench/tools/registry/land-auctions.ts:122-215`) never calls it, so the agent cannot see projected bids before submitting (`:183-193` returns only the engine reserve and days-to-close). Neighbour standing is static opening state (`src/farmbench/engine/scenario.ts:474`). [[lat.md/simulation#Determinism]]
- **Effect:** the "deterministic neighbour bids" edge cannot be used — an agent cannot size a sealed bid — and a strategy tuned on seed 1 transfers unchanged to all seeds, contrary to the persona's premise.
- **Fix:** add `projectedNeighbourBids`, `topNeighbourId` and `topNeighbourBidCentsPerAcre` to `get_land_auctions` using the same inputs as clearing; if seed-dependent competition is intended, derive appetite from the run seed via a dedicated RNG stream.

## F-03 — Medium — observation shows the wrong reserve

- **Evidence:** `buildSalesObservationSlices` publishes `slices.auctions.land` only from `state.landAuctions?.lots` with `status === 'open'` (`src/farmbench/engine/observe-views.ts:486-490`), and reports `reserveCents: lot.reservePriceCents ?? 0` (`:536`). On a fresh farm this list is empty because catalog lots are synthesized only inside `get_land_auctions` (`land-auctions.ts:133-192`). For rent lots the recorded catalog reserve is 28,000/ac while clearing uses the engine-derived reserve (~8,900/ac for soil C, cycle 1). [[lat.md/tools#Observations]]
- **Effect:** an observation-led agent either sees no auction at all or reads a reserve ~3× the one that actually gates the bid.
- **Fix:** synthesize catalog lots into the observation slice and emit `engineReserveCentsPerAcre` (the clearing value) plus `enablingTool: 'bid_on_land_auction'` and `requires: ['get_land_auctions']`.

## F-04 — High — no runtime auction evidence

- **Evidence:** no `get_land_auctions` or `bid_on_land_auction` call exists anywhere under `src/farmbench/runner/**`; only `tests/unit/engine/land-auctions-rent-renegotiation.test.ts` calls them. `SALES_MECHANIC_SCENARIOS` (`src/farmbench/runner/scripted.ts:45-58`) has no auction entry, and `docs/reference/scripted-year-baseline.json` records no auction cash, lease or parcel fields (top-level seed-1 profit −470,673). [[lat.md/validity-evidence#Baselines]]
- **Effect:** there is no fixed-seed artifact showing an auction win landing cash, land NAV, a lease or standing; the profitable seeds (2/3) are crop-driven and say nothing about auctions.
- **Fix:** add `land_auction_rent` and `land_auction_sale` driver specs that open, bid and settle at day 125/255, extend the baseline JSON and `scripts/check-reference-year.ts` with cash/lease/NAV deltas, and publish a reserve-strategy counterfactual.

## F-05 — Medium — caller bid is authoritative; first-price is undocumented at the tool boundary

- **Evidence:** `bidCents` comes from `numberArg(input, 'bidCents', numberArg(input, 'bidCentsPerAcre', numberArg(input, 'bid', reserveCents)))` (`src/farmbench/tools/registry/land-auctions.ts:305-313`) and is paid as `annualRentCentsPerAcre: bidCents` (`:418`) or `priceCents = Math.round(bidCents)` (`:474`). Only `priceCents`/`purchasePriceCents`/`salePriceCents` are classified as ignored (`:300-304`); the result reports `bidSource: 'first_price_sealed_bid'` (`:467,556`). [[lat.md/events-markets#Markets and prices]]
- **Effect:** a caller can overpay at will; there is no engine quote id or capped-bid rejection path, and the "caller price rejected in favour of engine quote" property does not hold for the clearing price (it does hold for land basis, which is now catalog-derived at `:487-495`).
- **Fix:** document first-price explicitly in the tool description, publish an `engineQuoteCentsPerAcre` id, and reject or confirm bids beyond a published band; continue to derive `marketValueCents` from the catalog (already done).

## F-06 — Medium — auction wins never move standing; rent paths diverge

- **Evidence:** `bid_on_land_auction` calls no `adjustReputation` (compare `src/farmbench/tools/registry/land-auctions.ts:414-472,496-560` with `request_rent_renegotiation` at `:629-635,671-677`). A second rent path `negotiate_lease` (`src/farmbench/tools/registry/community.ts`) uses landlord score instead of `renegotiateLeaseRent` (`land-auctions.ts:606-614`). [[lat.md/land-water#Leases]]
- **Effect:** winning an auction has no buyer-standing effect, and the same lease can get different rent outcomes depending on which tool the agent chooses.
- **Fix:** call `adjustReputation` on an auction win and converge both renegotiation tools on `renegotiateLeaseRent` or label them as distinct products.

## F-07 — Low — losing bids are not persisted

- **Evidence:** the `!auction.won` branch (`src/farmbench/tools/registry/land-auctions.ts:380-404`) and the below-reserve branch (`:329-345`) return result data with `suggestedBidCents` but write only `lastAuctionYearIndex`/`lastAuctionDay` into state (`:321-328`). No lot record is appended, so `get_land_auctions` still synthesizes the lot from its window (`:133-162`).
- **Effect:** an agent cannot confirm a failed attempt after the invoke boundary and gets no persisted retry target.
- **Fix:** append a `lost` lot record with reason and suggested bid, and assert no land/lease/cash mutation on rejection in a dispatcher test.

## F-08 — Low — per-acre alias on sale lots always fails

- **Evidence:** the handler folds `bidCentsPerAcre` into the same `bidCents` variable (`src/farmbench/tools/registry/land-auctions.ts:305-313`), but for sale lots `reserveCents` is a total (e.g. 6,300,000c, `auctions.json`). Supplying a plausible per-acre value (e.g. 40,000) therefore triggers `AUCTION_BELOW_RESERVE` (`:329-345`). The schema exposes both keys (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.bid_on_land_auction`).
- **Effect:** a native tool caller that uses the advertised per-acre alias on a sale lot cannot win, even though the schema suggests it is valid.
- **Fix:** for sale lots, multiply `bidCentsPerAcre` by parcel acres before comparing to the total reserve, or reject the alias explicitly with an enabling hint.

## F-09 — Info (Low) — probe limitation

- **Evidence:** three attempts to run `bun run farmbench run --driver scripted_farm_year --seed 1` failed with `EIO reading .../src/farmbench/cli.ts` and `Input/output error` on `node_modules/.bin/bun`. No result was fabricated.
- **Effect:** all conclusions are source- and artifact-verified; runtime auction behaviour remains unprobed in this run.
- **Fix:** re-run the fixed-seed driver and a new auction scenario on stable local storage with a pinned Bun path.

## F-10 — Info (verified working, no fix required)

- Tools registered once and reachable (`src/farmbench/tools/registry.ts:183`; `src/farmbench/tools/registry/land-auctions.ts:118-122,219-225,567-573`); fallback schemas expose `auctionId`, `bidCents`, `bidCentsPerAcre` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.bid_on_land_auction`). [[lat.md/tool-domains#Schema fallbacks]]
- `leaseAuctionReserveCentsPerAcre` is live for rent/renewal lots (`land-auctions.ts:283-292`) and `commodityCycleIndex` is state-derived from market price/base-price ratios (`src/farmbench/engine/lease-engine.ts:552-576`).
- `settleLeaseAuction` gates `WON`/`BELOW_RESERVE`/`OUTBID` (`lease-engine.ts:705-770`); a rent win adds a lease, leased parcel and field (`land-auctions.ts:414-472`), a sale win posts a balanced land/cash ledger with closing costs (`:474-508`) and catalog-derived `marketValueCents` (`:487-495`), and auction lease rent is collected on due days by the finance night system.
- Below-reserve and outbid results fail without land/lease/cash mutation (`land-auctions.ts:321-345,380-404`); auction windows are enforced (`:247-262`). [[lat.md/land-water#Leases]]

## Resolved since v1

- **Reserve computed then discarded (v1 F-01):** for rent/renewal lots the helper now gates clearing (`src/farmbench/tools/registry/land-auctions.ts:283-292`) and the reserve is published by the read tool (`:172-192`); sale lots remain flat (F-01 above).
- **Land basis minted from caller bid (v1 F-02):** `marketValueCents` is now catalog-derived (`land-auctions.ts:487-495`).
- **Missing closing costs (v1 F-05):** auction sale posts `parcelClosingCostsCents` (`land-auctions.ts:475,550`).
- **No read-side reserve / no suggested retry (v1 F-03, F-07):** `get_land_auctions` publishes `engineReserveCentsPerAcre` and `daysUntilClose` (`:183-192`) and rejections carry `suggestedBidCents` (`:341,393-399`).
- **Bid/settle tool absent (v1 F-08):** `bid_on_land_auction` is registered at `src/farmbench/tools/registry/land-auctions.ts:219-225,118`.

## Recommended fix order

1. **F-01, F-03** — make the engine reserve authoritative (or honestly document fixed-price sale lots) and publish the clearing reserve in both `get_land_auctions` and observation.
2. **F-02** — project neighbour bids in the read tool and decide whether competition should be seed-addressed.
3. **F-04** — add fixed-seed auction drivers and baseline deltas so settlement is runtime-verifiable.
4. **F-05, F-06, F-08** — document/enforce the bid policy, move standing on wins, and fix the per-acre alias for sale lots.
5. **F-07, F-09, F-10** — persist losing bids, re-run probes on stable storage and preserve verified wiring with regression tests.
