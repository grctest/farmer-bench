# Stage 3 — Sealed bids

Question: does `auctionBidsFromPrice` generate sealed bids with live callers the auction tool uses?

## Two bid authorities (source-verified)

| Authority | Definition | Live consumer | Basis |
|---|---|---|---|
| `auctionBidsForState` | `src/farmbench/engine/livestock-processing.ts:1193` | `manageLivestockDepth` auction branch (`registry-livestock-depth.ts:415`) | spread from persisted buyer standing via `auctionSpreadFractionForState` (`livestock-processing.ts:466`), seeded draws from the `livestock` stream |
| `auctionBidsFromPrice` | `src/farmbench/engine/livestock-processing.ts:1180` | `getAuctionQuote` (`src/farmbench/tools/registry/quotes.ts:592`) | fixed `AUCTION_BID_SPREAD_FRACTION` (0.16), caller-supplied `seedDraws` |

The auction tool does **not** use `auctionBidsFromPrice`. The two ladders also price different bases:

- Ring: `auctionBookValueCentsPerHead` (`registry-livestock-depth.ts:141`) = catalog cull-product
  price/lb × live weight lb × 0.74 dressing × condition factor × genetics premium/discount × sheep
  grade × welfare multiplier.
- Quote: `defaultCullPriceCentsPerHead({ speciesId })` with no weight, condition, welfare or genetics
  (`registry-livestock-depth.ts` is not involved at all).

## The quote's arguments are unreachable

`get_auction_quote`'s provider schema is only `{days, fromDay, limit, toDay, yearIndex, zone_id}`
(plus `dry_run` on the exported view), `additionalProperties:false`. Probes:

- `{ speciesId:'layer', head:1 }` → `must NOT have additional properties` ×3
- `{ machineId:'M-001' }` → `must NOT have additional properties`
- `{}` → `{kind:'livestock', head:1, referenceCentsPerHead:111840, bids:[107366,111840,116314],
  enablingTool:'cull_livestock'}`

So the machinery branch (`quotes.ts:554-586`, needs `machineId`) can never run, and the livestock branch
can only run on defaults for `dairy_cow`. Even in that default case it is disconnected from the ring's
prices: the probe's 111,840c reference versus 538c for the live layer auction on the same seed/state.

## What the ring does return

`AuctionResult` (`livestock-processing.ts:659-675`) exposes only the **winning** bid, its buyer id,
gross, commission, shrink, fee, spread, net and settlement. The three sealed bids produced by
`auctionBidsForState` are discarded, and the reserve is not part of the result. An agent cannot "read
the sealed bids" or see the reserve it bid against.

## Verdict

Broken/partial. The live ring has a deterministic seeded ladder, but the named helper is only an
advisory preview that cannot be called with real arguments, and the bids themselves are not observable.

## Fix

- Delete the parallel path: make `getAuctionQuote`'s livestock branch call the same
  `auctionBookValueCentsPerHead` + `auctionBidsForState` authority (or export a shared
  `auctionLadderForHerd(state, herd, head)` from the engine) and set `enablingTool` to
  `manage_livestock action:auction`.
- Give `get_auction_quote` a hand-written `inputSchema` allowing `machineId`, `herdId`, `head` and
  `speciesId`, or remove the branches it cannot reach.
- Return `bids` and `reserveCentsPerHead` in the auction result (post-sale disclosure is safe) or add a
  pre-sale quote tool.
