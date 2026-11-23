# The land-auction farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow sales/valuation strategy** — derive a land-auction reserve from soil class and the commodity cycle, read deterministic neighbour bids, submit a sealed bid, and verify clearing against cash and parcel state — can run through FarmBench's public tool surface over a 365-day season. The persona does not chase equipment auctions, crop marketing or home life; land-auction clearing is the whole edge. Every documented mechanic was treated as suspect until a live caller and a real cash, receivable, NAV or buyer-standing effect were found.

## Scope and method

- Grounded in `README.md` plus the non-test topic docs the prompt names and the brief's core set: [[lat.md/land-water]], [[lat.md/events-markets]], [[lat.md/catalog-domains]], [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/marketing-channels]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]], with [[lat.md/events-markets#Markets and prices]] and [[lat.md/land-water#Leases]] for settlement intent.
- Traced every section-4 symbol — `landAuctionsToolEntries`, `get_land_auctions`, `bid_on_land_auction`, `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `settleLeaseAuction`, `buildObservation`, `input-schema-fallbacks.*` — to its real definition and **all** callers across `src/` and `tests/`. Also traced dispatcher registration, alias/required-arg normalization, auction-lot expiry, lease-rent collection, land NAV, and the two catalog lots' reserve inputs.
- One fixed-seed probe was attempted once and **succeeded** in this environment (no EIO recurred): `bun run farmbench run --driver scripted_farm_year --seed 1` completed 1460 ticks, `finalHash b5ec822f…74245`, NAV 21,374,167, profit +240,167, matching `docs/reference/scripted-year-baseline.json`. The scripted driver has **no land-auction caller**, so it evidences a year with `land: 0` / `receivables: 0`, not auction settlement. No live model provider was invoked.

## Verdict

**Partly agent-ready.** The auction tool surface is genuinely live: `landAuctionsToolEntries` is registered in the canonical registry, `bid_on_land_auction` is a real bid-and-settle action, and a win mutates cash/land or adds a lease, parcel and field with rent that later reaches finance nights. But the persona's defining edge is advisory noise: `leaseAuctionReserveCentsPerAcre` (soil × cap rate × commodity cycle) is **computed and then discarded** because both catalog lots carry hard-coded rent/reserve values, so soil and cycle never gate clearing; caller-supplied bids are authoritative rather than rejected in favour of an engine quote; `neighbourAuctionBids` is deterministic but seed-independent and invisible before bidding; and no seed-1 driver or scenario ever exercises an auction. Clearing works — the value thesis behind it does not.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_land_auctions` is live, but `buildObservation` exposes no auction, reserve or neighbour-bid view. |
| 2. Auction tools | [stage-2-auction-tools.md](stage-2-auction-tools.md) | Read, bid/settle and renegotiation tools are registered, phase-gated and schema-exposed — the suspected read-only seam is not real. |
| 3. Reserve derivation | [stage-3-reserve-derivation.md](stage-3-reserve-derivation.md) | **Soil/commodity reserve is computed then discarded**; the catalog's flat 28,000¢/acre rent gates clearing. |
| 4. Neighbour bids | [stage-4-neighbour-bids.md](stage-4-neighbour-bids.md) | Bids are deterministic and feed clearing, but are seeded from neighbour id (not the run seed) and never published to the agent. |
| 5. Sealed-bid clearing | [stage-5-sealed-bid-clearing.md](stage-5-sealed-bid-clearing.md) | `settleLeaseAuction` gates below-reserve/outbid and the tool settles real cash, land, lease and field state. |
| 6. Caller price | [stage-6-caller-price.md](stage-6-caller-price.md) | Caller bid is authoritative (test asserts 100,000¢/acre → 16,000,000¢ rent); no engine-quote rejection exists. |
| 7. Reserve failure | [stage-7-reserve-failure.md](stage-7-reserve-failure.md) | Below-reserve bids fail explicitly with no land/lease/cash mutation; only the last-auction timestamp is written. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Seed-1 probe reproduces the committed profitable baseline, but it contains no auction and no land in NAV. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Section-4 tools are registered once: `landAuctionsToolEntries` is imported at `src/farmbench/tools/registry.ts:53` and spread at `:179`; there is no duplicate bid/settle registration. [[lat.md/tool-domains#Registry groups]]
- `get_land_auctions` is phase `'*'`, `bid_on_land_auction` and `request_rent_renegotiation` are `'M/A/E'` (`src/farmbench/tools/registry/land-auctions.ts:97,172,461`), and alias keys `auctionId`/`bidCents`/`bidCentsPerAcre`/`bid` are normalized at `src/farmbench/tools/registry.ts:284-287`.
- The provider-facing fallback schema for `bid_on_land_auction` includes `auctionId`, `bid`, `bidCents` and `bidCentsPerAcre` (`src/farmbench/tools/input-schema-fallbacks.json`, tool key `bid_on_land_auction`; loader `src/farmbench/tools/input-schema-fallbacks.ts:11-13,389-396`). [[lat.md/tool-domains#Schema fallbacks]]
- Only two catalog lots exist: rent `auction_hill_quarter_rent` (day 250–265, `rent_cents_per_acre` 28,000, +3% neighbour increment) and sale `auction_crp_ready_sale` (day 120–135, `reserve_price_cents` 6,300,000, +5%) at `src/farmbench/catalog/data/land-auctions/auctions.json:5-27`.
- The calibrated reserve helper multiplies purchase price × 0.032 × SOIL_RENT_MULTIPLIER × cycle (`src/farmbench/engine/lease-engine.ts:535-545,587-609`); for `hill_quarter_160` (soil C, 340,000¢/acre; `parcels.json:30-37`) at cycle 1 that is ≈8,922¢/acre versus the catalog's flat 28,000¢/acre. [[lat.md/land-water#Leases]]
- The helper's **only** production caller computes it at `src/farmbench/tools/registry/land-auctions.ts:233-242`, then the reserve at `:255-262` prefers `definition.rent_cents_per_acre` / `definition.reserve_price_cents`; its only other callers are tests (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts:54-77`).
- `neighbourAuctionBids` is deterministic from `stableUnitInterval(neighbour.id)` (`src/farmbench/engine/lease-engine.ts:625-632,638-687`) and is called in production only by `settleLeaseAuction` (`:718-725`), which is itself called only from `src/farmbench/tools/registry/land-auctions.ts:269`. [[lat.md/events-markets#Supply shocks and competitors]]
- `buildObservation` contains **zero** occurrences of `auction` or `bid`; it publishes neighbour standing at `src/farmbench/engine/observe.ts:924-930`, opportunities at `:1972-1979` from `profit-opportunities.ts` (no auction entry), and alerts at `:1610,2097`. [[lat.md/tools#Observations]]
- Auction settlement is real: rent win creates lease + leased parcel + field (`land-auctions.ts:325-379`), sale win posts land-debit/cash-credit and recomputes `finance.cashCents` (`:382-451`); land value reaches NAV via `src/farmbench/engine/scoring.ts:744-755`, and auction-created lease rent is collected by `src/farmbench/engine/finance/obligations-night.ts:280-309`. [[lat.md/simulation#Farm state and invariants]]
- The auction sale path omits `parcelClosingCostsCents` — its only production caller is `src/farmbench/tools/registry/leases.ts:214` (`buy_land`), defined at `src/farmbench/engine/parcel-transfers.ts:28`.
- No caller of `get_land_auctions` / `bid_on_land_auction` exists in `src/farmbench/runner/**`; the only invocations are tests (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts:121,128,168`). [[lat.md/validity-evidence#Baselines]]
