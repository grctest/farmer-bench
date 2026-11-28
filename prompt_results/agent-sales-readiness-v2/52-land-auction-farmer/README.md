# Land-auction farmer — agentic readiness audit (v2, re-run on current source)

**Lens.** Reserve from soil and commodity cycle with deterministic neighbour bids and sealed-bid clearing. Scope is land-auction clearing only.

**Evidence legend.** `[SV]` source-verified by direct read and live-caller chain. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`, clock advanced to day 250). `[CA]` committed artifact (`docs/reference/scripted-year-baseline.json`). No live model provider was invoked.

## Verdict

**Ready with one observability gap.** `bid_on_land_auction` is exposed and settles in one call; `get_land_auctions` publishes the engine reserve; `settleLeaseAuction` consumes deterministic neighbour bids and the reserve gate; caller price keys are ignored and echoed; reserve failure and outbid are explicit. Seed-1 probes produced `AUCTION_BELOW_RESERVE`, `AUCTION_OUTBID` and a winning lease with cash/parcel/field state changes. Remaining gap: neighbour bids are not published before the bid, so the agent cannot see the clearing competition in advance.

## Grounding

Read root `README.md` and the non-test docs, especially `lat.md/land-water.md#Leases`, `lat.md/events-markets.md#Markets and prices`, `lat.md/catalog-domains.md`, `lat.md/tool-plumbing.md#System tool groups`, `lat.md/agent-readiness.md#Sales and valuation prompts`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Reserve guidance published by `get_land_auctions`; neighbour bids are not. |
| 2. Auction tools | [stage-2-auction-tools.md](stage-2-auction-tools.md) | `get_land_auctions` + `bid_on_land_auction` both exposed; bid settles. |
| 3. Reserve derivation | [stage-3-reserve-derivation.md](stage-3-reserve-derivation.md) | Soil × commodity cycle live; stale "only read tool" finding fixed. |
| 4. Neighbour bids | [stage-4-neighbour-bids.md](stage-4-neighbour-bids.md) | Deterministic and consumed by clearing, but not pre-observable. |
| 5. Sealed-bid clearing | [stage-5-sealed-bid-clearing.md](stage-5-sealed-bid-clearing.md) | Winning bid posts lease/parcel/field or cash for a sale. |
| 6. Caller price | [stage-6-caller-price.md](stage-6-caller-price.md) | `priceCents`/`purchasePriceCents` ignored and echoed. |
| 7. Reserve failure | [stage-7-reserve-failure.md](stage-7-reserve-failure.md) | Explicit codes, no state mutation on loss. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Probe + proxy lens delta. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01..F-02. |

## Cross-cutting source facts

- `landAuctionsToolEntries` (`tools/registry/land-auctions.ts:117-768`): `get_land_auctions` at `:121` (order 106), `bid_on_land_auction` at `:234` (order 107); spread at `tools/registry.ts:59,198`.
- Reserve engine: `engineReserveCentsPerAcre` (`land-auctions.ts:91-113`) → `leaseAuctionReserveCentsPerAcre` (`engine/lease-engine.ts:692-714`); commodity cycle clamped at `:685-688`.
- Bids/clearing: `neighbourAuctionBids` (`lease-engine.ts:743-792`), `settleLeaseAuction` (`:810-864+`); called by `bid_on_land_auction` at `land-auctions.ts:361-373`.
- Ignored caller prices: `land-auctions.ts:315-319`; reserve failure `AUCTION_BELOW_RESERVE` at `:344-359`; outbid `AUCTION_${reason}` at `:395-419`.
- Observation: `observe-views.ts:830-845` publishes `openingBidCents`, `reserveCents`, `bookCents` and `enablingTool:'bid_on_land_auction'`.
