# Findings and fixes — live animal auction

**Verdict: NOT READY.** Sold lots settle real cash and NAV; the reserve/pass-in half of the lens is
unreachable and loss-free when reached.

Severity: **Critical** = the lens's core mechanic cannot happen; **High** = an AI agent cannot reach,
see or trust a required effect; **Medium** = a real but bounded correctness/consistency gap;
**Low** = hygiene, discoverability or coverage.

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F1 | Critical | Reserve failure is mathematically impossible in the live ring | 6 |
| F2 | High | `AUCTION_UNSOLD` records no unsold loss and discards gate state | 6 |
| F3 | High | The auction action is undiscoverable; `MANAGE_LIVESTOCK_ACTIONS` is a dead enum that omits it | 1–2 |
| F4 | High | The reserve is neither agent-settable nor disclosed | 5–6 |
| F5 | High | `get_auction_quote` is a schema-stub disconnected from the ring | 1, 3 |
| F6 | Medium | Auction never moves buyer standing and bypasses `getBuyerStanding` | 4, 8 |
| F7 | Medium | Auction skips procedure-history pricing and welfare-violation recording | 4 |
| F8 | Medium | A low-value hammer throws `RangeError` → `HARNESS_ERROR` | 4 |
| F9 | Medium | Sealed bids and reserve are not observable in the result | 3 |
| F10 | Low | Reserve/shrink constants are private tool-layer locals, misdescribed as engine-owned | 5 |
| F11 | Low | Auction silently ignores `cullClass`/`monthsLate`/`weightKg` without echoing | 2 |
| F12 | Low | The persona lens and the "auction" scripted scenario do not exercise the auction action | 8 |

---

## F1 [Critical] Reserve failure is mathematically impossible in the live ring

**Where:** `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
(auction branch, reserve at `:421-423`, `AUCTION_RESERVE_FRACTION` at `:89`);
`src/farmbench/engine/livestock-processing.ts#auctionBidsForState` (`:1193`),
`#auctionBidsAtSpread` (`:1156`), `#auctionSpreadFractionForState` (`:466`),
`#AUCTION_BID_SPREAD_FRACTION` (`:42`).

**Live-caller chain:** `manage_livestock` (`livestock.ts#livestockToolEntries`) → `manageLivestock`
(`registry-livestock.ts:416`) → `manageLivestockDepth` → `auctionBidsForState` → `auctionSale`.

**Why:** reserve = `0.85 × base`; bids are `base × (1 + (draw−0.5) × spread)` with
`spread ≤ 0.16`, so the worst possible top bid is `0.92 × base > 0.85 × base`. Every seed/day/herd
sells. `NO_BIDS` is also impossible because three default bidders always emit a bid.

**Evidence (fixed-seed probes):** seeds `1..8` each sold one head (winning 494–539c, all
`spread 0.136`); seed 1 with `reserveCentsPerHead: 999999` still sold at 538c.

**Fix:** base the reserve on persisted book value
(`Math.max(1, Math.round(herd.valueCents / herd.head)) × AUCTION_RESERVE_FRACTION`) or honour a caller
reserve within a published band, and return it.

---

## F2 [High] `AUCTION_UNSOLD` records no unsold loss and discards gate state

**Where:** `registry-livestock-depth.ts:433-439`; `AUCTION_UNSOLD` registered at
`src/farmbench/tools/tool-codes.ts:163`.

**Why:** the branch returns `{ state, code:'AUCTION_UNSOLD', data: result }`. It posts no yardage,
commission, shrink, transport or no-sale fee; writes no notice, movement or pass-in marker; moves no
standing; and returns the pre-gate `state`, so an evasion fine posted by `livestockSaleGate` is lost.
`lat.md/livestock.md` claims live sale and loss paths settle removed book value through the common
ledger; a pass-in is not a loss path here. The machinery auction
(`src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`, failed-reserve block
`:234-290`) already does this correctly with a 7,500c once-posted failed-sale fee and a relist path.

**Evidence:** source-verified; pure-function probe shows the below-reserve result is
`netCents:0, settlement:null` with no fee fields.

**Fix:** settle a real pass-in (yardage + published no-sale fee to `losses`/`cash`, auction shrink,
pass-in marker/notice with an enabling tool), return `gate.state`, and add a relist/retry recovery.

---

## F3 [High] The auction action is undiscoverable

**Where:** `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (description,
`:97`); `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` (`:3597`);
`src/farmbench/tools/livestock/lifecycle-verbs.ts#LIFECYCLE_VERB_GUIDE`.
`MANAGE_LIVESTOCK_ACTIONS` has no caller anywhere in `src/` (grep).

**Why:** `auction` (and `processor_delivery`) are absent from the description and the enum; the enum is
advertised as "agent-advertised" but nothing consumes it. The only advertisement is the browser-side
`src/_astro/src/game/action-catalog.ts#auction-livestock`.

**Evidence (probe):** `get_observation` (68,349 bytes) and `get_livestock_guide` (2,223 bytes) contain
no `"auction"` on seed 1; `manage_livestock action=auction` nevertheless returns `OK` through
`invokeTool`.

**Fix:** add `auction`/`processor_delivery` to the enum and description, add a lifecycle verb, and
surface an auction row in observation (see [01-orientation.md](01-orientation.md)).

---

## F4 [High] The reserve is neither agent-settable nor disclosed

**Where:** `registry-livestock-depth.ts:396-402` (`reserveCentsPerHead` in `ignoredArgs`),
`:421-423` (private reserve), `src/farmbench/engine/livestock-processing.ts#AuctionResult`
(`:659-675`, no reserve field).

**Why:** the persona "sets a reserve" cannot. A caller reserve is accepted by the schema but ignored,
and the engine reserve is never returned, so an agent cannot even learn the number it bid against.

**Evidence (probe):** seed 1 with `reserveCentsPerHead: 999999` → `OK`, `sold:true` at 538c;
`ignoredArgs` includes `reserveCentsPerHead`.

**Fix:** honour `reserveCentsPerHead` within published bounds (or publish the engine reserve in the
result and in observation), and include `reserveCentsPerHead` in `AuctionResult`.

---

## F5 [High] `get_auction_quote` is a schema-stub disconnected from the ring

**Where:** `src/farmbench/tools/registry/quotes.ts#getAuctionQuote` (`:529-611`; livestock branch
`:588-607`); `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` /
`#toolArgSchema` produce its provider schema.

**Why:** the exported schema admits only `days/fromDay/limit/toDay/yearIndex/zone_id` (+`dry_run`),
so `machineId`, `head` and `speciesId` are rejected; the machinery branch is unreachable and the
livestock branch can only run on defaults. The livestock branch uses fixed `seedDraws:[0.25,0.5,0.75]`
and `defaultCullPriceCentsPerHead({speciesId})` instead of the ring's seeded
`auctionBidsForState`/`auctionBookValueCentsPerHead`, and points at `cull_livestock` rather than
`manage_livestock action:auction`.

**Evidence (probe):** `{}` returns `referenceCentsPerHead:111840` for a dairy-cow default;
`{speciesId:'layer', head:1}` and `{machineId:'M-001'}` are rejected with
`must NOT have additional properties`. Same seed/state live layer auction: 538c.

**Fix:** hand-write its `inputSchema`, share one ladder authority with the ring, and fix the enabling
tool.

---

## F6 [Medium] Auction never moves buyer standing and bypasses `getBuyerStanding`

**Where:** auction branch has no `recordBuyerSale`/`recordSaleReputation` call;
`src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (`:153`) has no auction caller;
`auctionSpreadFractionForState` reads raw `counterpartyStanding['livestock_buyer']`
(`livestock-processing.ts:466-478`). Contrast `sellLivestock` (`registry-livestock.ts:2986`) and
`sellLivestockProduct` (`registry-livestock-sales.ts:1499`).

**Why:** `lat.md/scoring.md` names `getBuyerStanding` as the single standing accessor consumed by the
auction outlet; the ring bypasses it and writes nothing back. Its winners are synthetic
`buyer-a/b/c` ids, so no counterparty improves or worsens.

**Evidence (probe):** seed 1 auction: reputation map identical, `marketSalePaths` `null` before/after,
notice delta 0, while cash/NAV moved.

**Fix:** price the spread through `getBuyerStanding` and record the sale against the resolved
`livestock_buyer` key on every outcome.

---

## F7 [Medium] Auction skips procedure-history pricing and welfare-violation recording

**Where:** `registry-livestock-depth.ts:335-432`; compare
`src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` (`:145`) used by
`registry-livestock.ts:2799` and the processor branch (`:757-759` `recordWelfareViolation`).

**Why:** a herd with a calving complication is docked at `sell` and processor but not at the ring, and
a poor-transport auction applies the payout multiplier but records no violation. That makes the ring a
way to avoid welfare records while still paying the penalty.

**Evidence:** source-verified (no `procedureSaleMultiplier`/`recordWelfareViolation` in the branch).

**Fix:** apply the shared procedure multiplier to the base and record a violation when
`transport.violation` is true.

---

## F8 [Medium] A low-value hammer throws `RangeError` → `HARNESS_ERROR`

**Where:** `livestock-processing.ts#cullSettlementCents` (`:629-634`) called by `#auctionSale`
(`:748-755`); classified by `src/farmbench/tools/tool-codes.ts#classifyToolError`.

**Why:** when `gross − fee − shrink` is negative the helper throws, and the dispatcher classifies a
`RangeError` as a harness fault, failing the attempt for a legitimate sales outcome. Any per-head
hammer below ~158c (2% commission + 2.5% shrink + 150c yardage) triggers it, and
`auctionBookValueCentsPerHead` has a 1c floor.

**Evidence (probe):** `auctionSale({head:1,bids:[{bidderId:'buyer-a',priceCentsPerHead:100}],
reserveCentsPerHead:0,commissionBps:200,yardageCentsPerHead:150,shrinkPct:2.5})` throws
`cull settlement proceeds are unsafe`; `classifyToolError` → `{code:'HARNESS_ERROR', harness:true}`.

**Fix:** in `auctionSale`, return `sold:false` with a domain reason (or clamp net at zero and report
the shortfall) instead of letting the arithmetic throw.

---

## F9 [Medium] Sealed bids and reserve are not observable

**Where:** `livestock-processing.ts#AuctionResult` (`:659-675`); ladder discarded at
`registry-livestock-depth.ts:415-432`.

**Why:** only the winning bid is returned. An agent cannot see the competing sealed bids or the
reserve, so it cannot reason about clearing price, spread, or whether it should have held the lot.

**Evidence:** seed-1 probe data has `winningBidCentsPerHead` but no `bids` and no reserve.

**Fix:** include the sorted ladder and applied reserve in the result (post-sale disclosure is safe).

---

## F10 [Low] Reserve/shrink constants are private tool-layer locals, misdescribed as engine-owned

**Where:** `registry-livestock-depth.ts:88-89` (`AUCTION_SHRINK_PCT`,
`AUCTION_RESERVE_FRACTION`, neither exported); `lat.md/tool-plumbing.md` calls the reserve
"engine-owned" and "0.85 of book value".

**Why:** no quote/observation/lens can reuse the reserve, and the doc's "book value" is wrong (it is
the catalog-derived bid centre; probe: book 800c/head, reserve ≈457c).

**Evidence:** source-verified + seed-1 arithmetic.

**Fix:** move both constants beside the other auction constants in
`src/farmbench/engine/livestock-processing.ts`, export them, and correct the doc.

---

## F11 [Low] Auction silently ignores `cullClass`/`monthsLate`/`weightKg`

**Where:** `registry-livestock-depth.ts:396-402` lists only five ignored keys; `cullClass`,
`monthsLate`, `weightKg` appear in `fallbackArgKeysFor('manage_livestock')` and are honoured by the
sell path (`registry-livestock.ts:2759-2780`) but neither read nor echoed by the auction branch.

**Why:** the ignored-argument policy says every declared argument is honoured, echoed or rejected;
the auction neither reads nor echoes them, so an agent gets no signal that they were discarded.

**Evidence:** source-verified (compare the sell path's `rejectedCullArgs`).

**Fix:** add them to `auctionIgnoredArgs` (or honour `cullClass` as a discount-only input).

---

## F12 [Low] The persona lens and scripted "auction" scenario do not exercise the auction action

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
(`herdLens('43-live-animal-auction-farmer', 'herd value + health', ...)`, ~`:1405`);
`src/farmbench/runner/scripted.ts#SALES_MECHANIC_SCENARIOS` (`livestock_cull_auction`, `:833`) which
calls `cull_livestock`.

**Why:** the only artifact tied to this persona prices herd value/health, and the scenario named after
an auction sells through a different outlet. No automated path reaches `manage_livestock action=auction`
over a season, which is how the unreachable reserve stayed hidden.

**Evidence:** source-verified.

**Fix:** add an auction-driven scripted scenario (reserve-met and pass-in) and a lens on the auction net
plus pass-in loss.

---

## Verified working

- `manage_livestock action=auction` is registered, phase-gated (`M/A/E`), herd-gated, sale-gated and dispatched.
- A sold lot posts a balanced ledger entry: cash proceeds, livestock book-value credit, `losses` or `livestock_sales` margin; cash is re-derived from the ledger.
- Commission (`AUCTION_BASE_COMMISSION_BPS` 200), yardage (150c/head), shrink (2.5%) and the transport multiplier are applied once and reconcile: seed 1 gross 538 → net 353.
- NAV moves exactly once per sale: −447 = 353 − 800 book.
- Caller `bidSpreadFraction`, `reserveCentsPerHead`, `commissionBps`, `yardageCentsPerHead` and `shrinkPct` are echoed as ignored; `priceCentsPerHead` is filtered from the provider schema by `REJECTED_PRICE_ARG_KEYS`.
- The shared livestock sale gate blocks standstill, quarantine, withdrawal, clinical sickness, deadstock and certificate gaps before any head or cash moves.
