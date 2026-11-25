# Stage 3 — Bids

`auctionBidsFromPrice` must generate sealed bids that the live auction tool actually consumes. It does, and the v1 dishonest `ignoredArgs` report for `bidSpreadFraction` is now fixed.

## What works

- `auctionBidsFromPrice` is defined at `src/farmbench/engine/livestock-processing.ts:631-648`: it maps default bidders `['buyer-a','buyer-b','buyer-c']` to `priceCentsPerHead = max(0, round(base × (1 + (draw−0.5)×spreadFraction)))`.
- Its production caller passes engine `seedDraws` from `uniform(seed,'livestock',day,rngPhaseCoordinate(...),index)` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:315-329`) and the clamped spread (`:347-359`) into the helper at `:375-380`. Stream addressing keeps bids deterministic. [[lat.md/simulation#Determinism]]
- `spreadApplied`/`auctionIgnoredArgs` now distinguish an in-bounds `bidSpreadFraction` (reported in `appliedArgs`, `:360-364`) from an out-of-range value (clamped and reported ignored, `:365-369`). This closes v1 F-03.

## What is broken or missing for an AI agent

- The three bidders are always present (`:631-648` default), so `NO_BIDS` is structurally impossible for this path.
- A caller-supplied spread in `[0, 0.16]` is honoured (`registry-livestock-depth.ts:347-359`), which means the agent can shape the bid ladder even though the persona expects engine-owned price formation. Only out-of-range values are clamped.
- No bid ladder is exposed pre-sale; the agent sees `appliedBidSpreadFraction` only after the call (`:447`).

## How to fix

- Decide whether spread is engine-owned: if so, stop reading the caller key and always use `AUCTION_BID_SPREAD_FRACTION`; keep the honest applied/ignored reporting either way.
- Publish the sealed bid ladder (or at least base/reserve/fee schedule) through an `auction_quote` read tool.

## Evidence

- `src/farmbench/engine/livestock-processing.ts:25,631-648`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:315-329,340-380,447-462`; `tests/unit/tools/w1b-livestock-tool-fixes.test.ts:167-203`. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- Probe availability: `--seed 1` blocked by EIO; no bid ladder was measured.
