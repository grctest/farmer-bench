# The land-auction farmer — agentic readiness audit (v2)

This original v2 audit asks whether an agent can read a land auction, derive a reserve from soil and the commodity cycle, inspect deterministic neighbour bids, submit a sealed bid, and reconcile clearing to cash, parcels and leases over a 365-day season through the public tool surface. Every mechanic was re-derived from current source; v1 was used only as a gap checklist. No live model provider was invoked.

## Scope and method

- Grounded in root `README.md` and non-test docs: [[lat.md/land-water#Leases]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains#Products, markets, and finance]], plus core [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/marketing-channels]], [[lat.md/tool-catalog#Tool catalog#Money and risk]], [[lat.md/tool-domains#Argument normalization]], [[lat.md/agent-readiness#Sales and valuation prompts]], [[lat.md/simulation#Determinism]]. Test/cache, `plans/` and `deferred/` docs were excluded.
- Traced every section-4 symbol to definition and all callers in `src/` and `tests/`: `landAuctionsToolEntries`, `get_land_auctions`, `bid_on_land_auction`, `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `settleLeaseAuction`, plus catalog lots, the observation `auctions` slice, schema fallbacks, lease rent collection and NAV land valuation.
- The fixed-seed probe could not be reproduced (EIO on `bun`/`cli.ts`); no result was fabricated. Evidence is source-verified plus `docs/reference/scripted-year-baseline.json`; the limitation is F-09.

## Verdict

**Partially ready.** The auction tool group now exposes `get_land_auctions`, `bid_on_land_auction` and `request_rent_renegotiation`, and the soil/cycle reserve is genuinely authoritative for **rent/renewal** lots. The most important remaining gap is that **sale lots still clear against a flat catalog reserve while the computed engine reserve is only reported, not used**; neighbour bids are deterministic from neighbour identity (not the run seed) and never exposed before bidding, and no committed scenario exercises any auction tool, so there is no runtime cash/land/lease evidence.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `sales.auctions` exists but only for recorded lots and shows the catalog reserve, not the engine reserve. |
| 2. Auction tools | [stage-2-auction-tools.md](stage-2-auction-tools.md) | Bid/settle tool is exposed and reachable; flight is gated by phase and auction window. |
| 3. Reserve derivation | [stage-3-reserve-derivation.md](stage-3-reserve-derivation.md) | Soil/cycle helper is authoritative for rent lots, advisory for sale lots. |
| 4. Neighbour bids | [stage-4-neighbour-bids.md](stage-4-neighbour-bids.md) | Deterministic and consumed by clearing, but seed-independent and invisible before the bid. |
| 5. Sealed-bid clearing | [stage-5-sealed-bid-clearing.md](stage-5-sealed-bid-clearing.md) | Real lease/parcel/field or cash/land settlement with closing costs; no standing on win. |
| 6. Caller price | [stage-6-caller-price.md](stage-6-caller-price.md) | First-price bid is intentionally authoritative; ignored price aliases and engine-derived basis limit minting. |
| 7. Reserve failure | [stage-7-reserve-failure.md](stage-7-reserve-failure.md) | Explicit below-reserve/outbid rejection with suggested bid; losing lot is not persisted. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No auction driver or baseline fields; seed 1 top-level reference is unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Tool group `landAuctionsToolEntries` (`src/farmbench/tools/registry/land-auctions.ts:118`) registers `get_land_auctions` (order 106), `bid_on_land_auction` (107) and `request_rent_renegotiation` (108); spread into the registry at `src/farmbench/tools/registry.ts:183`. [[lat.md/tool-domains#Registry groups]]
- `leaseAuctionReserveCentsPerAcre` (`src/farmbench/engine/lease-engine.ts:587-609`) = purchase price/acre × 3.2% cap rate × soil multiplier (A+ 1.12…C 0.82, `:539-545`) × commodity-cycle index (`:552-576`); one production caller, `engineReserveCentsPerAcre` (`src/farmbench/tools/registry/land-auctions.ts:92-114`). [[lat.md/land-water#Leases]]
- Catalog lots (`src/farmbench/catalog/data/land-auctions/auctions.json`): rent lot `auction_hill_quarter_rent` opens day 250–265 with `reserve_price_cents` 28,000 and `rent_cents_per_acre` 28,000; sale lot `auction_crp_ready_sale` opens day 120–135 with `reserve_price_cents` 6,300,000 (total).
- The bid handler uses `engineReservePerAcre` only for rent/renewal (`land-auctions.ts:283-292`); sale lots use `definition.reserve_price_cents ?? opening_bid_cents` and merely report `engineQuoteCentsPerAcre` (`:293-299,466,555`).
- `neighbourAuctionBids` (`src/farmbench/engine/lease-engine.ts:638-687`) derives appetite from `stableUnitInterval(neighbour.id)` (`:625-632`) — stable across seeds — and is called only by `settleLeaseAuction` (`:705-770`); the read tool never projects bids. [[lat.md/simulation#Determinism]]
- `settleLeaseAuction` computes `clearingBidCentsPerAcre = max(agentBid, topNeighbourBid)` (`lease-engine.ts:729-732`), but the handler pays the agent's `bidCents` (`land-auctions.ts:418,474`) as a documented `bidSource: 'first_price_sealed_bid'`.
- No `bid_on_land_auction`/`get_land_auctions` call exists in `src/farmbench/runner/**`; the only callers are tests. `docs/reference/scripted-year-baseline.json` contains no auction fields, and its top-level seed-1 profit is −470,673 cents.

## Verdict details and probe

The single fixed-seed probe attempt failed with `EIO reading ".../src/farmbench/cli.ts"` and `Input/output error` on the Bun binary; further attempts were not reproducible. No runtime number is claimed from a probe; the committed baseline is used as reproducibility evidence only.
