# Land-auction farmer — agentic readiness audit (v2)

**Lens.** Reserve from soil and commodity cycle with deterministic neighbour bids and sealed-bid clearing. Excludes direct land sale and lease-income accounting except where auction clearing changes them.

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## Verdict

**Partially ready (source-verified).** `get_land_auctions` and `bid_on_land_auction` are both registered and clearing really changes cash, lease and parcel state; neighbour bids are deterministic and consumed by clearing. Two design gaps: (1) the soil/cycle-derived reserve is applied only to rent/renewal lots — sale lots use the catalog reserve or opening bid, so the advertised "reserve from soil and commodity cycle" is not universal; (2) neighbour bids are hash-deterministic from neighbour identity, not seed-derived, and are not shown in observation.

## Grounding

Non-test docs: root `README.md`, `lat.md/land-water.md#Leases`, `lat.md/events-markets.md#Events`, `lat.md/catalog-domains.md#Operations catalogs`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-plumbing.md#System tool groups`, `lat.md/simulation.md#Determinism`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lots/reserve visible; neighbour bids absent. |
| 2. Auction tools | [stage-2-auction-tools.md](stage-2-auction-tools.md) | Read + bid/settle in one registered tool pair. |
| 3. Reserve derivation | [stage-3-reserve-derivation.md](stage-3-reserve-derivation.md) | Soil/cycle reserve applies to rent/renewal only. |
| 4. Neighbour bids | [stage-4-neighbour-bids.md](stage-4-neighbour-bids.md) | Deterministic from neighbour id, not seed; consumed by clearing. |
| 5. Sealed-bid clearing | [stage-5-sealed-bid-clearing.md](stage-5-sealed-bid-clearing.md) | Cash out or lease/parcel creation live. |
| 6. Caller price | [stage-6-caller-price.md](stage-6-caller-price.md) | Price overrides ignored; bid is a caller input gated by reserve. |
| 7. Reserve failure | [stage-7-reserve-failure.md](stage-7-reserve-failure.md) | Explicit `AUCTION_BELOW_RESERVE`/`OUTBID`. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Source-verified; no probe. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01..F-03. |

## Cross-cutting source facts

- Tools at `src/farmbench/tools/registry/land-auctions.ts`: `landAuctionsToolEntries:117`, `get_land_auctions:121`, `bid_on_land_auction:234`; registered via `src/farmbench/tools/registry.ts:198`.
- Helpers at `src/farmbench/engine/lease-engine.ts`: `leaseAuctionReserveCentsPerAcre:691`, `neighbourAuctionBids:742`, `settleLeaseAuction:809`; `commodityCycleIndex` used at `land-auctions.ts:295`.
