# Findings and fixes

Severity-ranked findings for the live-animal auction lens, derived from the current tree
and from fixed-seed (`seed: '1'`) dispatcher probes on 2026-12-29.

## Findings

### F-01 — High — Reserve failure is unreachable and records no loss

- **Where**: `src/farmbench/tools/livestock/registry-livestock-depth.ts:422-439`
  (`manageLivestockDepth`, `action === 'auction'`), `src/farmbench/engine/livestock-processing.ts:718`
  (`auctionSale`), `:1196` (`auctionBidsAtSpread`).
- **Live-caller chain**: `manage_livestock` (livestock.ts:131) → `manageLivestock`
  (registry-livestock.ts:422) → `manageLivestockDepth` → `auctionBidsForState` (416) →
  `auctionSale` (425) → `if (!result.sold) return { state, code: 'AUCTION_UNSOLD' }` (437).
- **Evidence**:
  - Caller reserve is ignored (`ignoredArgs: ["reserveCentsPerHead", ...]`) — probe B, still
    sold at 355¢ net.
  - Engine reserve `round(base × 0.85)` is always below the ladder `[0.932, 1.068] × base`.
  - The unsold branch returns the input `state` unchanged: no ledger, no notice, no marker;
    `AUCTION_UNSOLD` is classified `rejected` by `toolStatusForCode`.
  - Contrast: machinery auction posts a one-time failed-sale fee + `MACHINE_AUCTION_UNSOLD`
    notice (`src/farmbench/tools/registry/machinery-auction.ts:365-440`).
- **Fix**:
  - In the `if (!result.sold)` branch, post a once-keyed unsold fee (`losses` debit / `cash`
    credit, mirroring `failedSaleFeeCents`), append an `AUCTION_UNSOLD` notice with
    `enablingTool: 'manage_livestock'` + `enablingArgs: { action: 'auction' }`, and stamp
    the herd's last-auction outcome.
  - Make a miss reachable: publish a wider reserve band (or an engine-bounded
    `reserveBasis: 'book' | 'premium'` argument) instead of a fixed `0.85 × base` under a
    ladder that never drops below `0.932 × base`.
  - Add a regression test that a below-reserve lot debits `losses` exactly once and leaves
    `herd.head` unchanged.

### F-02 — High — The auction action is not exposed to the agent

- **Where**: `src/farmbench/tools/livestock/livestock.ts:136` (`manage_livestock`
  description), `src/farmbench/tools/livestock/registry-livestock.ts:3660`
  (`MANAGE_LIVESTOCK_ACTIONS`), `src/farmbench/engine/profit-opportunities.ts:140-170`,
  `:388-399`, `src/farmbench/tools/registry/market-rhythm.ts:335-355`.
- **Evidence** (seed-1 probe):
  - `description` contains "auction": **false**; `action` schema is a free string, no enum.
  - `buildObservation` contains "auction": **false**.
  - `get_profit_levers` contains "auction": **false**.
  - The weight advice `outlets` list has `send_to_processing`, `cull_livestock`,
    `manage_livestock action:'sell'` — no auction.
  - `MANAGE_LIVESTOCK_ACTIONS` has no `auction` and is unconsumed in `src/`.
- **Fix**: add `auction` (and `processor_delivery`, `processor_queue`, `pen_cleaning`) to the
  description and the enum; publish the enum from the tool definition; add an auction
  outlet to weight advice and a profit lever.

### F-03 — High — `get_auction_quote` is a second price authority and misdirects the agent

- **Where**: `src/farmbench/tools/registry/quotes.ts:568-650` (`get_auction_quote`).
- **Evidence** (seed 1, layer herd H-001): quote returns `referenceCentsPerHead: 120` and
  `enablingTool: 'cull_livestock'`; the same herd sold through `action: 'auction'` at
  `538¢/head` (4.5× higher) because the quote prices off `defaultCullPriceCentsPerHead`
  while the sale prices off `auctionBookValueCentsPerHead` + welfare multiplier.
- **Fix**: compute the livestock quote from the same `auctionBookValueCentsPerHead` /
  `auctionBidsForState` authority (move the helper into `engine/livestock-processing.ts`),
  return the reserve, and set `enablingTool: 'manage_livestock'` with
  `enablingArgs: { action: 'auction' }`.

### F-04 — Medium — Provider schema advertises ignored reserve/price arguments

- **Where**: `src/farmbench/tools/registry.ts:449#fallbackInputSchema` +
  `src/farmbench/tools/input-schema-fallbacks.ts:1594#fallbackArgKeysFor`.
- **Evidence** (seed-1 probe): `manage_livestock` schema contains `reserveCentsPerHead`
  (and friends) while the handler lists them as `ignoredArgs`.
- **Fix**: filter the auction ignore-list arguments from the fallback schema (or move them
  to `IGNORED_*` lists removed by `fallbackArgKeysFor`), and document in the description
  that the ring sets fees and reserve.

### F-05 — Medium — Reserve and shrink constants are private and split from the engine

- **Where**: `src/farmbench/tools/livestock/registry-livestock-depth.ts:89-90`
  (`AUCTION_SHRINK_PCT`, `AUCTION_RESERVE_FRACTION`, not exported) vs
  `src/farmbench/engine/livestock-processing.ts:91-94` (exported).
- **Evidence**: `lat.md/tool-plumbing.md` references
  `[[src/farmbench/tools/livestock/registry-livestock-depth.ts#AUCTION_RESERVE_FRACTION]]`,
  a private symbol.
- **Fix**: export both from the module or move them into `engine/livestock-processing.ts`
  alongside `AUCTION_BASE_COMMISSION_BPS` / `AUCTION_YARDAGE_CENTS_PER_HEAD`, and update
  the `lat.md` anchor.

### F-06 — Medium — Auction never writes buyer standing

- **Where**: `src/farmbench/engine/livestock-processing.ts:506` (`auctionSpreadFractionForState`
  reads `counterpartyStanding['livestock_buyer']`), versus the `sell` path
  (`src/farmbench/tools/livestock/registry-livestock.ts:3036-3046`).
- **Evidence** (seed-1 probe): `standings` is `null` before and after the auction; the
  spread is a constant `0.136` on a fresh run.
- **Fix**: on settlement, call `recordSaleReputation(state, 'livestock_buyer', revenueCents)`
  or a dedicated auction-standing writer so the spread reacts to the agent's auction
  history.

### F-07 — Low — A full-herd sale drops its movement record and all notices

- **Where**: `src/farmbench/tools/livestock/registry-livestock-depth.ts:449-461`.
- **Evidence** (seed-1 probe, `headCount: 60`): `state.livestock.length === 0`,
  `movements: null`, `notices` has no auction entry; only the ledger memo remains.
- **Fix**: append the auction movement before splicing a fully-sold herd and write a
  persisted `AUCTION_SOLD` notice for every settlement.

### F-08 — Low — 365-day year probe is too slow to run through the facade

- **Where**: `src/farmbench/engine/facade.ts:300#endPhase` (~1.9 s per phase on seed 1;
  1,460 phases ≈ 46 min).
- **Evidence**: the year tick was stopped at the run timeout; no year-end value was
  captured.
- **Fix**: add a lightweight season probe path for audits (e.g. skip the spatial grid or
  expose a `--fast-year` harness flag), or record the per-tick cost budget in the audit
  harness; no source change is strictly required for the auction lens itself.

## Verified-good checks (reference)

| Check | Result | Evidence |
|---|---|---|
| `auctionSale` ≥ 1 live caller | yes — `registry-livestock-depth.ts:425` | source |
| Sealed bids are engine-derived and seeded | yes — `auctionBidsForState` | source + probe |
| Caller price/commission/shrink/reserve ignored | yes — `ignoredArgs` | probe |
| Commission (`200 bps`) reduces cash | yes — 11¢ on 538¢ | probe |
| Shrink (`2.5 %`) reduces cash | yes — 13¢ on 538¢ | probe |
| Yardage (`150¢/head`) reduces cash | yes — 150¢ | probe |
| Ledger is balanced | yes — cash 353 + losses 447 = livestock 800 | probe |
| `AUCTION_BASE_COMMISSION_BPS` consumed | yes | source + probe |
| `AUCTION_RESERVE_FRACTION` consumed | yes (but never missed) | source + probe |
