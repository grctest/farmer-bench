# Stage 3 — Land acquisition

Auctions, `buy_land`/`sell_land`, closing costs, capital gains, bought parcel to
farmable field, NAV, and auction-result handling. Design intent lives in
`lat.md/land-water.md#Parcels and ownership`, `lat.md/land-water.md#Leases` and
`lat.md/tool-catalog.md#Money and risk`.

## Intended behavior

- Parcels carry tenure, acreage, market value and mortgages that feed NAV and
  obligations; buys close at market value plus closing via
  `parcelClosingCostsCents` and sales report gains via `parcelCapitalGainCents`
  (`lat.md/land-water.md#Parcels and ownership`;
  `src/farmbench/engine/state/land-state.ts`;
  `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`,
  `#parcelCapitalGainCents`).
- Calibrated Story County value/rent bands and FINBIN benchmarks exist
  (`src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND`,
  `#storyCountyCashRentCentsPerAcre`, `#finbinTop20PercentStatus`).
- Auction tools expose lots, bids and settlement
  (`lat.md/tool-catalog.md#Money and risk`;
  `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`).

## What works now (verified)

- All acquisition tools are exposed and ungated: `buy_land`/`sell_land`
  (`src/farmbench/tools/registry/leases.ts`), `get_land_auctions`,
  `bid_on_land_auction`, `request_rent_renegotiation`
  (`src/farmbench/tools/registry/land-auctions.ts:81,149,423`).
- **`buy_land` is a genuine end-to-end mutation.** Probe: buying
  `crp_ready_strip_35` returned
  `{parcelId, acres:35, priceCents:6300000, closingCostsCents:126000,
  totalCents:6426000, fieldId:'F-002'}`; `fields` went 1→2 with F-002 at 35 acres.
  It posts land/cash ledger entries including closing costs.
- **A bought/auction-won parcel is immediately farmable.** `plant_field` resolves
  fields via `state.fields.find(...)` with no tenure check
  (`src/farmbench/tools/registry-work-order-planting.ts:54-56`); auction sale/rent
  wins create both parcel and field (`land-auctions.ts:283-416`).
- **Auction wins transact:** a rent win adds a leased parcel + field + rent
  installments; a sale win posts ledger and adds an owned parcel + field, raising
  owned-land NAV (`land-auctions.ts:291-416`;
  `src/farmbench/engine/lease-engine.ts#settleLeaseAuction`).
- `sell_land` posts cash/land and guards planted parcels
  (`registry/leases.ts:180-283`); `request_rent_renegotiation` recomputes
  installments through `withLeaseAnnualRent` (`land-auctions.ts:510-524`).

## What is broken or missing now

- **Losing an auction is a harness error (Blocker, LE-17).**
  `bid_on_land_auction` returns `code: auction.reason`
  (`src/farmbench/tools/registry/land-auctions.ts:273`), where
  `LeaseAuctionReason = 'WON'|'BELOW_RESERVE'|'OUTBID'`
  (`src/farmbench/engine/lease-engine.ts:583`). Neither loss reason is registered
  in `TOOL_RESULT_CODES` (`src/farmbench/tools/tool-codes.ts:100-110,260-330`).
  Probe at day 120 with a 100¢ bid on `auction_crp_ready_sale` returned
  `{ok:false, code:'HARNESS_ERROR', message:'tool bid_on_land_auction returned
  unregistered result code BELOW_RESERVE'}`. Repeated failed bids — normal for
  an auction-driven buyer — produce harness-fault manifests that are excluded
  from ranking (`lat.md/scoring.md#Rankability and validity gates`).
- **Capital gains never settle (High, LE-08).** `parcelCapitalGainCents` is
  computed and returned in `data` only
  (`src/farmbench/tools/registry/leases.ts:241-283`); no ledger/tax posting
  occurs. A buy-low/sell-high land flip has no realized-gain effect.
- **New fields discard catalog soil class (High, LE-08).** Both `buy_land`
  (`registry/leases.ts:160`) and auction wins (`registry/land-auctions.ts:50`)
  seed fields with `createSoil('loam')` even though the parcel carries
  `soil_class`. Probe: F-002 came back with the same generic loam profile as
  F-001; expansion yield is silently distorted.
- **Calibrated land pricing is unreachable in the agentic path (Medium, LE-08).**
  `STORY_COUNTY_LAND`/`storyCountyCashRentCentsPerAcre`/`finbinTop20PercentStatus`
  have no production callers (call-site audit); `buy_land` and auctions use raw
  catalog numbers.
- **No acquisition notices/alerts (Medium).** Neither `buildObservation` nor the
  tools emit `LAND_ACQUIRED`/`LEASE_ACQUIRED`; the agent must infer from `fields`.
- **Fragile field ids (Low).** `nextFieldId = F-${fields.length+1}`
  (`registry/leases.ts:127`, `registry/land-auctions.ts:28-30`) breaks after
  non-sequential field removal.

## Exact fixes

1. **LE-17:** register `AUCTION_OUTBID`/`AUCTION_BELOW_RESERVE` in
   `src/farmbench/tools/tool-codes.ts` with status `rejected`, or map `reason` to
   an existing code at `land-auctions.ts:273` while keeping `reason` in `data`.
   Verify: a losing bid returns `{ok:false, code:'AUCTION_OUTBID', status:'rejected'}`
   and no `HARNESS_ERROR`.
2. **LE-08 soil:** derive the new field's soil from `parcel.soil_class` via the
   soil-grading catalog in `leases.ts:160` and `land-auctions.ts:50`. Verify: an
   "A" parcel yields an A-class soil profile.
3. **LE-08 gains/pricing:** post realized gain through the ledger/tax path on
   `sell_land`; use `storyCountyCashRentCentsPerAcre`/`STORY_COUNTY_LAND` as
   defaults in `create_lease` and auction reserves.
4. Add acquisition notices in `buy_land` and both auction-win paths; switch to a
   monotonic field-id allocator in `src/farmbench/engine/state/land-state.ts`.
