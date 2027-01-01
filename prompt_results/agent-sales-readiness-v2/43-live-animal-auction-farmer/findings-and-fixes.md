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

## Implementation status

Status as of 2026-12-31, after implementing and running targeted probes/tests against the
current tree. The original findings above are retained verbatim as audit evidence.

### F-01 — High — Reserve failure is unreachable and records no loss

- **Status**: Implemented and verified.
- **Files/symbols changed**:
  - `src/farmbench/engine/livestock-processing.ts` — added and exported
    `AUCTION_RESERVE_FRACTION`, `AUCTION_PREMIUM_RESERVE_FRACTION`,
    `AUCTION_FAILED_SALE_FEE_CENTS`, `AuctionReserveBasis`, and the shared
    `auctionLotPricing` authority.
  - `src/farmbench/tools/livestock/registry-livestock-depth.ts` (`manageLivestockDepth`
    `action === 'auction'`) — accepts `reserveBasis: 'book' | 'premium'`; a below-reserve
    lot now posts a once-keyed failed-sale fee (`losses` debit / `cash` credit), stamps
    `herd.lastAuctionOutcome`, appends an `AUCTION_UNSOLD` notice with
    `enablingTool: 'manage_livestock'`, and returns `code: 'OK'` with `sold: false`,
    `reserveCentsPerHead`, `reserveBasis`, `failedSaleFeeCents` and `feeOnceKey`.
  - `src/farmbench/engine/state/herd-state.ts` — added `HerdAuctionOutcome` and
    `HerdState.lastAuctionOutcome`.
- **Evidence**: `bun test tests/unit/sales-readiness-live-auction-farmer.test.ts` — test
  `a premium reserve is unsold, posts one failed-sale fee and stamps the herd` passes;
  probe `/tmp/probe-auction2.ts` showed `premium` reserve -> `sold:false`,
  `reason:RESERVE_NOT_MET`, cash delta `-500`, herd head unchanged (`60`), one
  `AUCTION_UNSOLD` notice, and a same-day retry charged `0`.
- **Intentional behavior change**: caller `reserveCentsPerHead` remains engine-ignored and
  echoed (revenue cannot be minted); reachability now comes from the published
  `reserveBasis` choice. A reserve miss is a settled `OK` outcome rather than a
  `rejected` `AUCTION_UNSOLD` envelope.

### F-02 — High — The auction action is not exposed to the agent

- **Status**: Implemented and verified.
- **Files/symbols changed**:
  - `src/farmbench/tools/livestock/livestock.ts` — description documents `auction`
    (headCount, transport, reserveBasis) and the ring-set fees/reserve.
  - `src/farmbench/tools/registry.ts` (`fallbackInputSchema`) — `manage_livestock`
    `action` now publishes the enum from `ALL_MANAGE_LIVESTOCK_ACTIONS` (includes
    `auction`).
  - `src/farmbench/engine/profit-opportunities.ts` — added the `auction` profit lever
    (`auctionLotPricing`, availability, relevance 32) so it surfaces in
    `get_profit_levers` and the bounded observation slice.
  - `src/farmbench/tools/registry/market-rhythm.ts` — weight-class `outlets` now include
    `manage_livestock action:auction`.
  - `src/farmbench/tools/registry/foundation.ts` — `get_herd_status` publishes an
    `auction` enabling-tool block with the reserve basis options and last outcome.
- **Evidence**: test `provider schema and observation expose the auction action` passes;
  probe output `SCHEMA action enum contains auction`, `OBS_AUCTION true`,
  `HERD_STATUS_AUCTION true`, `LEVERS_AUCTION true`.

### F-03 — High — `get_auction_quote` is a second price authority and misdirects the agent

- **Status**: Implemented and verified.
- **Files/symbols changed**:
  - `src/farmbench/tools/registry/quotes.ts` (`get_auction_quote`) — livestock branch now
    selects the owned herd (or accepts `herdId`), builds the same seeded draws, calls
    `auctionLotPricing`, returns `reserveCentsPerHead`, `reserveBasis`,
    `appliedBidSpreadFraction`, `welfareMultiplier`, and sets
    `enablingTool: 'manage_livestock'` with `enablingArgs: { action: 'auction', herdId,
    headCount }`.
  - `src/farmbench/engine/livestock-processing.ts` — new single
    `auctionBookValueCentsPerHead` + `auctionLotPricing` authority.
- **Evidence**: test `the auction quote reuses the live ladder and points at the auction
  action` passes (quote bids match the live winning bid and reserve). Probe seed 1:
  quote `referenceCentsPerHead: 506`, bids `[504, 535, 512]`; sale clears at `535` with
  the same `430` reserve and `enablingTool: manage_livestock`.

### F-04 — Medium — Provider schema advertises ignored reserve/price arguments

- **Status**: Implemented and verified (schema honesty).
- **Files/symbols changed**:
  - `src/farmbench/tools/livestock/livestock.ts` — description marks
    `reserveCentsPerHead/commissionBps/shrinkPct/yardageCentsPerHead/bidSpreadFraction`
    as echoed-only and ring-owned.
  - `src/farmbench/tools/input-schema-fallbacks.ts` — audited these keys with
    disposition `echoed`; added `reserveBasis`/`reserve_basis` as `honoured` keys and
    published them through `V6_MANAGE_LIVESTOCK_ACTION_KEYS`.
- **Evidence**: same schema test passes; `reserveBasis` is accepted and honoured while
  the five caller-price keys remain echoed as `ignoredArgs` (verified by
  `w1b-livestock-tool-fixes` auction test and existing ignored-args tests).

### F-05 — Medium — Reserve and shrink constants are private and split from the engine

- **Status**: Implemented and verified.
- **Files/symbols changed**:
  - `src/farmbench/engine/livestock-processing.ts` — `AUCTION_RESERVE_FRACTION`,
    `AUCTION_PREMIUM_RESERVE_FRACTION`, `AUCTION_SHRINK_PCT`,
    `AUCTION_FAILED_SALE_FEE_CENTS` now live in the engine and are exported alongside
    `AUCTION_BASE_COMMISSION_BPS` and `AUCTION_YARDAGE_CENTS_PER_HEAD`.
  - `src/farmbench/tools/livestock/registry-livestock-depth.ts` — local private copies
    removed; imports the engine constants.
  - `lat.md/tool-plumbing.md` — anchor updated to
    `src/farmbench/engine/livestock-processing.ts#AUCTION_RESERVE_FRACTION` and documents
    the premium basis and failed-sale fee.
- **Evidence**: `lat check` reports no error for the edited `tool-plumbing.md` section
  (the repository has 275 pre-existing lat errors from unrelated files).

### F-06 — Medium — Auction never writes buyer standing

- **Status**: Implemented and verified.
- **Files/symbols changed**:
  - `src/farmbench/engine/livestock-processing.ts` (`auctionSpreadFractionForState`) —
    reads `getBuyerStanding(state, 'livestock_buyer').score` (one printed standing
    authority instead of the raw delivery-standing map).
  - `src/farmbench/tools/livestock/registry-livestock-depth.ts` — settled auctions call
    `recordBuyerSale(state, 'livestock_buyer', result.netCents)`.
- **Evidence**: test `a settled auction writes buyer standing and a persisted sale notice`
  passes (`livestock_buyer` reputation 50 -> 51, spread 0.12 -> 0.1208 on the next lot).
- **Intentional behavior change**: the fresh-run spread is now `0.12` (neutral standing
  50) rather than `0.136` (legacy hard-coded 70). The stale assertion in
  `tests/unit/engine/p0-livestock-integrity.test.ts` was updated to `0.12`.

### F-07 — Low — A full-herd sale drops its movement record and all notices

- **Status**: Implemented and verified.
- **Files/symbols changed**:
  - `src/farmbench/tools/livestock/registry-livestock-depth.ts` — every auction outcome
    appends a persisted `AUCTION_SOLD` or `AUCTION_UNSOLD` notice including herd, head,
    buyer, bid, reserve and net; surviving herds receive `lastAuctionOutcome` plus the
    `sale` movement. The full-herd sale now leaves a persisted `AUCTION_SOLD` notice and
    balanced ledger posting naming the buyer; the per-herd `movements` ring still leaves
    with the removed herd, matching the existing `sell` path.
  - `src/farmbench/engine/state/herd-state.ts` — `lastAuctionOutcome` stamp.
- **Evidence**: test `a settled auction writes buyer standing and a persisted sale notice`
  (full `headCount` sale -> `livestock.length === 0`, notice `AUCTION_SOLD`); probe
  `/tmp/probe-full.ts` confirms posting `Auction layer x60` and the notice.

### F-08 — Low — 365-day year probe is too slow to run through the facade

- **Status**: Blocked (environment-limited), with short-horizon verification added.
- **Evidence**:
  - Timing probe (`bun /tmp/probe-tick.ts`): 4 `endPhase` ticks took 13,862 ms =
    ~3.5 s/phase; 1,460 phases is ~1.4 hours, over the per-run task budget.
  - Verification that survives is covered by test `auction proceeds survive a phase tick
    in cash and the ledger` (sale posting present after `endPhase`, cash >= before+net).
  - No source change was made for the audit harness itself; the original finding noted no
    source change was strictly required for the auction lens.
