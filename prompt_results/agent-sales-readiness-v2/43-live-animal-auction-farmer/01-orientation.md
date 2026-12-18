# Stage 1 — Orientation

Question: do observation and livestock reads expose the auction action, bid bands and reserve guidance
before an agent commits animals?

## What the design docs promise

- `lat.md/livestock-systems.md` (Movement, processing, and reportables): live-animal auction and cull
  outlets exist beside the processor; `manageLivestockDepth` accepts a requested head count and
  `auctionBookValueCentsPerHead` derives bids from herd weight and condition.
- `lat.md/tool-plumbing.md` (Livestock sales and processing): "On the auction path,
  `AUCTION_RESERVE_FRACTION` (0.85 of book value) and `AUCTION_SHRINK_PCT` (2.5) are engine-owned while
  caller bid/reserve/commission/shrink values are echoed as ignored."
- `lat.md/marketing-channels.md` and `lat.md/events-markets.md`: sale channels and buyer terms are
  state-derived, and every sale path publishes what it will settle.
- `lat.md/scoring.md` (Settlement trust boundaries): `getBuyerStanding` is "the single
  counterparty-standing accessor consumed by spot, direct, elevator, forward, auction, custom-hire,
  co-op and finished-good outlets".

The docs therefore describe an auction the agent can *see*: an action, a reserve basis, bid terms and a
buyer-standing read.

## What the code actually exposes

- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` builds `SalesObservation.auctions`
  from `state.machineAuctions` and `state.landAuctions` only (`observe-views.ts:1492-1552`). There is no
  livestock-auction row, no reserve, and no bid band. The `culls` slice (`observe-views.ts:1554-1587`)
  points at `manage_livestock action:sell`, not the ring.
- `src/farmbench/engine/observe.ts#buildObservation` publishes that slice (`observe.ts:5338`), so the
  omission is the whole observation surface, not a UI detail.
- `src/farmbench/tools/livestock/lifecycle-verbs.ts#LIFECYCLE_VERB_GUIDE` maps incubate, place, molt,
  cull, pickup and dump; `get_livestock_guide` returns them as `lifecycleVerbs` with no auction entry.
- `src/farmbench/tools/registry/quotes.ts#getAuctionQuote` is the only auction quote tool. Its livestock
  branch (`quotes.ts:588-607`) uses `defaultCullPriceCentsPerHead({speciesId})`, fixed
  `seedDraws: [0.25, 0.5, 0.75]` and `auctionBidsFromPrice`, and names `enablingTool: 'cull_livestock'` —
  a different outlet from `manage_livestock action:auction`.
- The only place auction is advertised is the browser's Guided Farm catalog:
  `src/_astro/src/game/action-catalog.ts#auction-livestock` (`toolName: 'manage_livestock'`,
  `fixedArgs: { action: 'auction' }`). That is a human-mode surface, not the AI tool description.

## Runtime probe (seed 1)

`bun -e` driving `createRun({seed:'1'})` + `createSession` + `invokeTool`:

| Call | Observed |
|---|---|
| `get_observation {}` | 68,349 bytes of JSON; no `"auction"` substring anywhere. |
| `get_livestock_guide {}` | 2,223 bytes; keys `speciesId,catalogUnits,catalogCycle,layerStarterHead,ration,cycle,forecast,prerequisites,canonicalReads,lifecycleVerbs`; no `"auction"`. |
| `get_auction_quote {}` | `{kind:'livestock', head:1, referenceCentsPerHead:111840, bids:[107366,111840,116314], fees:{commissionBps:200, yardageCentsPerHead:150}, enablingTool:'cull_livestock'}` |
| `get_auction_quote {speciesId:'layer', head:1}` | Rejected: `must NOT have additional properties` ×3. |
| `get_auction_quote {machineId:'M-001'}` | Rejected: `must NOT have additional properties`. |

The exported provider schema for `get_auction_quote` is
`{days, fromDay, limit, toDay, yearIndex, zone_id}` (+ `dry_run` on the exported view) with
`additionalProperties:false`; `machineId`, `head`, `speciesId`, `bookCents` and `condition` are absent.
Both real branches of `getAuctionQuote` read arguments the schema rejects, so the tool can only be
called with `{}` and always reports the default dairy-cow ladder.

## Verdict

**Broken for the auction lens.** The action, bid band and reserve guidance are absent from every
agent-facing read, and the one quote tool that mentions a bid ladder is unreachable with its own
arguments and points at a different sale outlet. `getBuyerStanding` is never reached from the auction
path despite the scoring doc naming auction as a consumer.

## Fix

1. Add `auction` to the `manage_livestock` description and to
   `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`, and add an auction
   lifecycle verb to `LIFECYCLE_VERB_GUIDE`.
2. Add `slices.auctions.livestock` rows in `buildSalesObservationSlices` carrying herd id, head,
   engine reserve, bid band (`min/max` of `auctionBidsForState`), book cents per head, and
   `enablingTool: 'manage_livestock action:auction'`.
3. Give `get_auction_quote` a hand-written `inputSchema` (or name `machineId`/`herdId`/`head` in its
   description) and make its livestock branch call the same `auctionBookValueCentsPerHead` +
   `auctionBidsForState` authority the ring uses.
