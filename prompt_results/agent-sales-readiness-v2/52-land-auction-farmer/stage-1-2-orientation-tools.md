# Stages 1-2 - Orientation and auction tools

## Stage 1 - Orientation
Does `buildObservation` surface land auctions, reserve guidance and neighbour
bids before bidding?

| Gate | Evidence | Class |
|---|---|---|
| Open land lots surfaced | `observe-views.ts:982-985` filters `status === 'open'` - but it reads `state.landAuctions.lots`, and catalog lots are never written to state; only won/closed lots exist, so the slice is empty in practice (NEW-01) | source-verified |
| Lot fields | `openingBidCents`, `reserveCents`, `bookCents`, `enablingTool: 'bid_on_land_auction'` (`observe-views.ts:1026-1035`) | source-verified |
| Neighbour bids surfaced | **No** - the slice shows no neighbour bid list; bids are only computed inside `bid_on_land_auction` | source-verified |
| Reserve guidance | `reserveCents` shown; `get_land_auctions` adds `engineReserveCentsPerAcre` when parcel+definition resolve (`land-auctions.ts:173-204`) | source-verified |
| Alerts | `observe-alerts.ts:980-988` emits auction notices pointing at `bid_on_land_auction` | source-verified |

**Result: partially functional.** Catalog lots and reserves never reach
`buildObservation` (NEW-01) - only the explicit `get_land_auctions` read shows
them - and the deterministic neighbour bids the persona is meant to inspect are
not disclosed before bidding.

## Stage 2 - Auction tools
Call `landAuctionsToolEntries` and `get_land_auctions` through the dispatcher;
is a bid/settle action also exposed?

| Gate | Evidence | Class |
|---|---|---|
| `get_land_auctions` | `land-auctions.ts:123` | source-verified |
| `bid_on_land_auction` | `land-auctions.ts:236` (bid + settle in one handler) | source-verified |
| rent renegotiation tools | `land-auctions.ts:602,708` | source-verified |
| Registered | `registry.ts:202` | source-verified |
| Phase | get is `*`; bid is `M/A/E` (`land-auctions.ts:126,239`) | source-verified |

**Result: fully functional.** The premise that only a read tool exists is
stale. There is no separate "settle" tool because `bid_on_land_auction` settles
atomically (`land-auctions.ts:369-421,431-595`).
