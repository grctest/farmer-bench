# Findings and fixes

Severity: **High** = blocks the loop, invalidates a run, or pays/mints a value
the other path cannot; **Medium** = reachable but wrong, unobservable, or
misleading; **Low** = advisory/provenance/schema/evidence debt.

Every finding cites a file/symbol pair with its live-caller chain and, where
executed, a fixed-seed (`--seed 1`) probe. Probes were in-memory
`createRun`/`createSession`/`invokeTool` or pure helper calls; no files were
written and no test suite was run.

## Summary

| Id | Severity | Stage | One line |
|---|---|---|---|
| F-LIMIT-1 | High | 6 | `SCHED-${scheduled.length+1}` mints duplicate ids; next placement is refused |
| F-LIMIT-2 | High | 6 | Named-lot typo/unsaleable lot falls back to another lot |
| F-LIMIT-3 | High | 6 | Under-specified order sells the whole first saleable lot |
| F-LIMIT-4 | High | 6 | `productId`/`inventoryLotId` mismatch throws out of the Night tick |
| F-FRICTION-1 | High | 8 | Night limit fills bypass all spot-sale friction |
| F-FRICTION-2 | High | 8 | Spot friction charges the settlement-vs-market gap as a second spread |
| F-WEIGHT-1 | Medium | 3/4 | Advice `species` is rejected by its own enabling tool |
| F-WEIGHT-2 | Medium | 3 | Advice targets sit 5–14% below engine market weights |
| F-WEIGHT-4 | Medium | 3 | Advice carries no payout and names only one of several outlets |
| F-BID-1 | Medium | 2 | Bid is unexecutable and may exceed the settleable quote |
| F-SIGNAL-1 | Medium | 4 | No combined bid+advice decision surface |
| F-SIGNAL-2 | Medium | 4 | Bid/quote `crop` is a market alias `sell_spot` cannot sell |
| F-ORIENT-1 | Medium | 1 | Observation exposes no cash bid or weight advice |
| F-ROUTE-1 | Medium | 5 | Report days are force-enabled in sessions; no disable; `enable` is a no-op |
| F-LIMIT-5 | Medium | 6 | Partial fill deletes the remainder |
| F-LIMIT-6 | Medium | 6 | `expiresDay` has no year anchor |
| F-LIMIT-7 | Medium | 6 | No cancel/amend path for resting orders |
| F-LIMIT-10 | Medium | 6 | `parkedOrders.crossing` quotes the market close, not the lot quote Night fills on |
| F-PRICE-1 | Medium | 7 | `priceCentsPerBu` advertised but silently ignored by `place_limit_order` |
| F-PRICE-2 | Medium | 7 | `dueDay`/`dueYearIndex` advertised but silently ignored |
| F-REPORT-2 | Medium | 8 | Livestock-on-feed report moves quotes no sale reads |
| F-EVID-1 | Medium | 8 | Bid/advice-driven proceeds have no committed evidence |
| F-EVID-2 | Medium | 8 | `limit_order_fill` scenario records placement only |
| F-BID-2 | Low | 2 | Bid coordinate ignores year and phase |
| F-BID-3 | Low | 2 | Unbound bid has no comparison quote |
| F-BID-4 | Low | 2 | Bid is dominated by `get_spot_quote` |
| F-WEIGHT-3 | Low | 3 | Advice covers only cattle/hog |
| F-WEIGHT-5 | Low | 3 | Species-only call with no weight assesses 0 kg as `wait` |
| F-SIGNAL-3 | Low | 4 | No quantity/limit/net-proceeds recommendation |
| F-ORIENT-2 | Low | 1 | Sales slices are pruned in the wrong order |
| F-ROUTE-2 | Low | 5 | Mostly-read tool carries the full mutation schema |
| F-ROUTE-3 | Low | 5 | `calendar` omits enabled/applied/next status |
| F-LIMIT-8 | Low | 6 | Non-bushel orders are accepted but can never fill |
| F-LIMIT-9 | Low | 6 | Fill notice reports gross quantity, not paid quantity |
| F-PRICE-3 | Low | 7 | Ignored-argument policy not enforced for the migration union |
| F-REPORT-1 | Low | 8 | Report step rewrites the day's realized close used for calibration |

---

## High

### F-LIMIT-1 (High) — Length-derived scheduled ids collide

- **Where:** `src/farmbench/tools/registry/markets.ts#place_limit_order`, line
  410 (`id: \`SCHED-${state.scheduled.length + 1}\``).
- **Chain:** `place_limit_order` → `state.scheduled` append →
  `runner/dispatcher.ts#invokeToolCore` post-handler
  `engine/state/invariants.ts#assertStateInvariants` (lines 1618–1639 and
  1398–1401) rejects duplicates → later `engine/market-system.ts#settleLimitOrdersNight`
  filters by id (line 1827).
- **Observed (seed 1):** place A (`SCHED-1`), place B (`SCHED-2`), settle A →
  place C → `VALIDATION_ERROR {"reason":"INVARIANT_VIOLATION","message":"state
  contains duplicate scheduled item IDs"}`. If a duplicate ever reaches Night,
  the id filter removes both rows while the captured `resting` loop can still
  execute the second.
- **Fix:** allocate from a persisted high-water mark (the
  `engine/apiary-gates.ts#allocateColonyId`/`apiaryColonyHighWater` pattern) or
  a shared `uniquePrefixedId('SCHED', state.scheduled.map(i => i.id))` helper.
  Apply the same fix to the other length-based scheduled ids
  (`tools/registry/markets.ts:1892` processing, `tools/registry/programs.ts:695,1052`,
  `tools/registry/logistics.ts:580`, `tools/livestock/registry-livestock-depth.ts:831`,
  `tools/livestock/registry-livestock-sales.ts:2337`).

### F-LIMIT-2 (High) — A named lot that is missing or unsaleable sells another lot

- **Where:** `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`,
  lines 1721–1730.
- **Chain:** `place_limit_order` accepts any `inventoryLotId` (only the
  flower gate is checked, `markets.ts:399–408`) → Night selection tries the
  named lot, then `productId`, then `saleable[0]`.
- **Observed:** source-verified; a named lot reserved by a crop-share/haul
  contract or a typo is excluded from `saleable` and the order proceeds against
  a different lot. Contrast `markets-tool-sell-spot.ts:418–427`, which refuses a
  missing named lot.
- **Fix:** if `inventoryLotId` is supplied, require that exact lot to be
  present and saleable; otherwise reject with `UNKNOWN_LOT`/`LOT_NOT_SALEABLE`.
  Never fall back to another lot when one was named.

### F-LIMIT-3 (High) — Under-specified order liquidates a whole lot

- **Where:** `place_limit_order` (`markets.ts:384–431`, no required args) and
  `settleLimitOrdersNight` (`market-system.ts:1743–1753`, `item.quantity ??
  lot.quantity`; lot fallback at 1730).
- **Chain:** `REQUIRED_TOOL_ARGS` (`tools/registry.ts:491–608`) has no entry →
  `place_limit_order {priceCents: 1}` parks → Night resolves `saleable[0]` →
  sells the whole lot.
- **Observed (seed 1):** resting order without `quantity` shows
  `restingAfter ["SCHED-2:999999:whole"]` and `parkedOrders [{quantity:0}]`.
- **Fix:** require at least one of `inventoryLotId`/`productId`, a positive
  `quantity`, and a positive `priceCents`; refuse to guess a lot or a quantity.

### F-LIMIT-4 (High) — Inconsistent product/lot ids throw out of the Night tick

- **Where:** `place_limit_order` accepts both ids without cross-validation;
  `settleLimitOrdersNight` picks by lot id (1721–1724) but calls `sellSpotLot`
  with `crop = item.productId ?? lot.productId` (1732) → `engine/markets.ts#sellSpotLot`
  throws `RangeError` when `lot.productId !== crop` (980–989).
- **Chain:** uncaught in the tick; `tools/tool-codes.ts#classifyToolError`
  (1017–1030) maps an unexpected `RangeError` to a harness fault.
- **Observed (seed 1):** `settleLimitOrdersNight` threw
  `RangeError: insufficient soybean inventory` for a corn lot named with
  `productId: 'soybean'`.
- **Fix:** validate `productId === inventoryLotId's product` (or
  `marketCrop` equality) at placement; at settlement, derive `crop` from the
  selected lot, not from an unchecked argument.

### F-FRICTION-1 (High) — Night limit fills bypass spot-sale friction

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, lines
  791–798 (charges `spotSaleFrictionCents`) versus
  `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`, lines
  1784–1800 (calls `sellSpotLot` directly).
- **Chain:** both settle the same lot through `sellSpotLot`; only the tool-layer
  spot path charges fee + slippage + spread (`engine/transaction-friction.ts`,
  lines 285–332).
- **Observed (seed 1), same 10 bu lot:** `sell_spot` gross 4000, friction 610,
  net 3390; Night limit fill cash delta 4000. An agent can park a 1-cent limit
  and collect the full quote one phase later.
- **Fix:** one friction authority for every sale path. Either charge the same
  friction in `settleLimitOrdersNight` or drop it from `sell_spot`; do not leave
  two prices for the same lot.

### F-FRICTION-2 (High) — The "spread" friction double-charges the settlement-vs-market gap

- **Where:** `markets-tool-sell-spot.ts:793–798` passes
  `bidUnitCents: effectivePrice` (settled quote) and `askUnitCents: unitPrice`
  (market quote) into `engine/transaction-friction.ts#spotSaleFrictionCents`
  (307–332), whose spread leg is `bidAskSpreadCents` = `max(0, ask - bid)`
  (12–16).
- **Chain:** `sell_spot` → `spotSaleFrictionCents` → `bidAskSpreadCents`.
- **Observed (seed 1):** market 460, settled 400 → spread 60 c/bu × 10 =
  600c, plus fee 8c and slippage 2c = 610c on a 4000c sale (15.25%). A
  `sell_product` call passes bid = ask, so its spread is 0; the distortion is at
  this call site.
- **Fix:** if a spread is intended, pass a real bid and ask from one market and
  settle at the mid; otherwise remove the spread leg from `sell_spot`. Never
  pass the settled price and the market reference as two sides of a spread.

## Medium

### F-WEIGHT-1 (Medium) — Advice `species` is rejected by its own enabling tool

- **Where:** `tools/registry/market-rhythm.ts#marketRhythmSpecies` (28–41),
  result at 206/249–266; `tools/registry/markets.ts#send_to_processing`
  species matching (1441–1517).
- **Observed (seed 1):** advice `{species:'cattle', enablingTool:'send_to_processing'}`;
  `send_to_processing {herdId, species:'cattle'}` → `VALIDATION_ERROR
  actualSpecies: 'beef_cow_calf'`; `{species:'cattle'}` → `INSUFFICIENT_INVENTORY`;
  `{herdId}` → OK `PROC-0-1-1`.
- **Fix:** return the raw `herd.speciesId` (for example `saleSpeciesId`) and an
  exact argument template `{ herdId, headCount }`; do not publish a marketing
  class under the name `species`.

### F-WEIGHT-2 (Medium) — Advice targets disagree with engine market weights

- **Where:** `engine/market-rhythm.ts#WEIGHT_CLASSES` (39–42: cattle target
  620, hog 120) versus `engine/livestock-health.ts#COHORT_MARKET_WEIGHT_KG`
  (287–292: feedlot 650, swine 140), with payout linear in weight
  (`tools/registry/markets.ts:1688–1700`).
- **Observed:** source-verified constants. Following `sell` at target gives up
  ~5% (cattle) and ~14% (hog) of carcass payout; `processorWeightBounds`
  (`engine/livestock-processing.ts:249–277`) is the outlet's real band.
- **Fix:** derive the marketing targets from `COHORT_MARKET_WEIGHT_KG` (or the
  processor bands) and publish the expected payout beside the advice.

### F-WEIGHT-4 (Medium) — Advice has no payout and names only one outlet

- **Where:** `market-rhythm.ts` weight branch (263–265) names
  `send_to_processing` only; live alternatives are `manage_livestock action:sell`
  and `cull_livestock`, priced by
  `tools/livestock/registry-livestock.ts#cullQuoteForHerd` (2587–2622).
- **Fix:** include `cullQuoteForHerd`/processor expected payout and all valid
  outlets with their enabling arguments.

### F-BID-1 (Medium) — The bid is unexecutable and may exceed the settleable quote

- **Where:** `engine/market-rhythm.ts#cashBidCents` (268–291);
  `tools/registry/market-rhythm.ts` bid branch (152–169) pairs
  `spreadCentsPerUnit` with `enablingTool: 'sell_spot'`.
- **Observed (seed 1):** day 2 corn close 500 → bid 510; `sell_spot` settles from
  the quote, not the bid.
- **Fix:** label the value `advisory: true, settlementAuthority: false` and
  return the expected net sale price; do not point `sell_spot` at a number it
  will not pay.

### F-SIGNAL-1 (Medium) — No combined bid+advice decision surface

- **Where:** separate branches of `tools/registry/market-rhythm.ts` (79–171,
  173–267); no persisted signal writer (`engine/market-advice.ts` imports
  `market-rhythm.ts` only for `supplyShockReadContext`, line 27).
- **Fix:** return one typed `decision` block with tool, args, expected gross/net
  and basis; optionally persist it as an advice signal so `sell_spot {signalRef}`
  can consume it.

### F-SIGNAL-2 (Medium) — Bid/quote `crop` is a market alias `sell_spot` cannot sell

- **Where:** `engine/markets.ts#spotQuoteForLot` line 862
  (`crop = marketCrop(lot.productId)`), `marketCrop` 770–774,
  `sellSpotLot` 980–989.
- **Observed (seed 1):** bid on a `corn_early` lot returns `crop:'corn'`;
  `sell_spot {crop:'corn', lotId}` → `INVALID_SALE "insufficient corn inventory"`;
  `{crop:'corn_early'}` → OK 4000c. `get_spot_quote` has the same field.
- **Fix:** publish `saleCropId: lot.productId` (raw) beside `marketCropId`, or
  make `sellSpotLot` compare through `marketCrop`.

### F-ORIENT-1 (Medium) — Observation exposes no cash bid or weight advice

- **Where:** `engine/observe.ts#Observation.marketReport` (2981–2990, built
  4258–4270) with `enablingTool: get_forecast_calibration` (694); no
  `cashBid`/`weightClass` field anywhere; `observe-views.ts` only fans in
  `marketRhythmAlerts` (5071).
- **Fix:** add a bounded `marketSignals` slice and point the market slice at
  `manage_markets`.

### F-ROUTE-1 (Medium) — Report days are force-enabled in sessions, with no disable

- **Where:** `runner/dispatcher.ts#createSession` (418–426) stamps
  `enableMarketRhythm` (`engine/market-rhythm.ts:183–192`); the tool has no
  `disable` action; `engine/profit-opportunities.ts` still offers
  `market_rhythm` ("Opt into scheduled market report days", 300–304, gated only
  on `state.market`, 612–613).
- **Fix:** either make it truly opt-in or add `disable`, return the status, and
  stop advertising the opt-in when it is already active.

### F-LIMIT-5 (Medium) — Partial fill deletes the remainder

- **Where:** `settleLimitOrdersNight` fill cap (1743–1753) and removal
  (1824–1829).
- **Observed:** source-verified: `fillQuantity = min(available, item.quantity)`,
  then the row is removed whenever `canFill`, even when
  `fillQuantity < item.quantity`.
- **Fix:** write the remaining quantity back to the row (and keep it resting)
  instead of deleting it.

### F-LIMIT-6 (Medium) — `expiresDay` has no year anchor

- **Where:** `place_limit_order` line 411 (never stamps `dueYearIndex`);
  `settleLimitOrdersNight` line 1739 (`item.dueYearIndex ?? clock.yearIndex`).
- **Observed:** an order placed day 350 with `expiresDay: 30` is due immediately
  that Night.
- **Fix:** accept `expiresYearIndex`, or roll a past `expiresDay` into next year
  at placement.

### F-LIMIT-7 (Medium) — No cancel or amend path for resting orders

- **Where:** `grep "kind === 'limit_order'"` finds only placement
  (`markets.ts:412`), observation (`observe-views.ts:1469`) and the Night sweep
  (`market-system.ts:1686`). No tool removes or edits the row.
- **Fix:** add `cancel_limit_order` (and an amend that replaces the row) keyed
  by order id, with a notice.

### F-LIMIT-10 (Medium) — `parkedOrders.crossing` disagrees with the Night fill

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`,
  lines 1468–1489 (`engineQuoteCents = marketPrice(market, crop)`, `quantity:
  item.quantity ?? 0`) versus `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`,
  lines 1734–1738 (`spotQuoteForLot`) and 1752 (`item.quantity ?? lot.quantity`).
- **Observed (seed 1):** lot quote 400, market 460. `place_limit_order
  {quantity:10, priceCents:450, expiresDay:100}` → observation
  `{engineQuoteCents:460, crossing:true, quantity:10}`; the Night sweep did
  **not** fill (quote 400 < 450) and kept the order. An order without
  `quantity` shows `quantity: 0` while the sweep would sell the whole lot.
- **Fix:** compute `engineQuoteCents` with the same `spotQuoteForLot` the
  executor uses, publish the effective quantity (`item.quantity ?? lot.quantity`),
  and reuse one helper so the badge and the fill cannot disagree.

### F-PRICE-1 (Medium) — `priceCentsPerBu` advertised but silently ignored

- **Where:** `place_limit_order` reads only `priceCents` (line 413); the
  provider schema includes `priceCentsPerBu` via `fallbackArgKeysFor`
  (`input-schema-fallbacks.ts`). `REJECTED_PRICE_ARG_KEYS` (750–762) does not
  include it, so `runner/dispatcher.ts#assertSourceDerivedArgs` (158–184)
  echoes nothing.
- **Observed (seed 1):** `{productId:'corn', quantity:100, priceCentsPerBu:600,
  expiresDay:30}` → OK `{id:'SCHED-1', amountCents:0}`, no `ignoredArgs`.
- **Fix:** add it to the rejected set and echo it, or honour it as a
  `priceCents` alias.

### F-PRICE-2 (Medium) — `dueDay`/`dueYearIndex` advertised but ignored

- **Where:** `place_limit_order` reads `expiresDay` (411); the schema includes
  `dueDay`/`dueYearIndex` through `COMMON_TOOL_ARG_KEYS`.
- **Fix:** accept them as aliases or remove them from the tool's schema.

### F-REPORT-2 (Medium) — Livestock-on-feed report moves quotes no sale reads

- **Where:** `engine/market-rhythm.ts#MARKET_REPORTS` (line 35, cattle/hog) and
  `advanceMarketRhythmNight` (224–233); `engine/markets.ts#DEFAULT_PRICE_PROFILES`
  cattle/hog (422–433). A `grep` of `marketPrice` call sites finds no livestock
  sale consumer; `send_to_processing` uses catalog product prices
  (`tools/registry/markets.ts:1616–1724`) and `cullQuoteForHerd` uses herd state
  (`tools/livestock/registry-livestock.ts:2531–2622`).
- **Observed (seed 1, day 210):** cattle 150000 → 148755, hog 45000 → 44627,
  corn unchanged, notice "-83 bps".
- **Fix:** have the report move something a sale prices (a live weight/cull
  quote), or mark it informational and stop mutating cattle/hog quotes.

### F-EVID-1 (Medium) — Bid/advice-driven proceeds have no committed evidence

- **Where:** no `marketRhythm`/`cashBid`/`weightClass` entry in
  `docs/reference/scripted-year-baseline.json`; the only committed limit-order
  row is the non-filling scenario below.
- **Fix:** add a paired lens (sell on the bid/advice vs sell on the prior close)
  and a report-day scenario with a quote/NAV delta to the reference artifact.

### F-EVID-2 (Medium) — `limit_order_fill` records placement only

- **Where:** `docs/reference/scripted-year-baseline.json` lines 76–92
  (`targetValueFlowCents: 0`, `toolCodes: [place_limit_order OK]`);
  `runner/scripted.ts` spec 735–743 only places, and 62–65 excludes it from core.
- **Fix:** make the scenario reach Night with a named lot and record the cash
  and buyer-standing delta; include it in the core set.

## Low

- **F-BID-2** (`engine/market-rhythm.ts:283–290`): the draw uses `state.clock.day`
  only, so the same day in every year returns the same bid (seed-1 probe:
  year 0 and year 1 day 1 both 494). Fold `yearIndex`/phase into the coordinate.
- **F-BID-3** (`tools/registry/market-rhythm.ts:110–119`): the unbound bid has no
  `spotQuoteCentsPerUnit`; only the lot-bound form does. Return the reference
  quote for both.
- **F-BID-4** (`tools/registry/quotes.ts:105–144`): `get_spot_quote` already
  publishes the authoritative settlement quote for a lot, phase `'*'` and
  read-only. The bid adds noise, not information; fold it into the quote tool or
  give it a distinct decision purpose.
- **F-WEIGHT-3** (`market-rhythm.ts:39–42`, `tools/registry/markets.ts:1418`):
  weight advice covers cattle/hog only while `send_to_processing` also handles
  sheep, broiler and layer.
- **F-WEIGHT-5** (`tools/registry/market-rhythm.ts:230–249`): species-only call
  with no `weightKg` assesses 0 kg as `wait`; require a positive weight.
- **F-SIGNAL-3** (`tools/registry/market-rhythm.ts:250–266`): no quantity,
  limit, head count or net-proceeds recommendation is returned.
- **F-ORIENT-2** (`engine/observe-views-slices.ts:51–69`): prune order drops
  `saleableLots`/`parkedOrders` before `auctions`/`culls`; reorder or raise the
  900-character budget.
- **F-ROUTE-2** (`tools/registry/market-rhythm.ts:44–275`): no `readOnly` flag,
  so the provider sees the full mutation union (~484 keys); split read actions
  or make the schema action-aware.
- **F-ROUTE-3** (`tools/registry/market-rhythm.ts:70–78`): `calendar` omits
  `enabled`/`appliedReports`/`nextReport`; return `marketRhythmStatus`.
- **F-LIMIT-8** (`engine/market-sale-paths.ts:287–308`,
  `market-system.ts:1714–1720`): placement blocks only flower lots, but the Night sweep
  keeps only `unit === 'bu'`; a hay/kg order cannot fill.
- **F-LIMIT-9** (`market-system.ts:1801–1809`): the fill notice reports
  `fillQuantity` at `quoteCents`, while the ledger pays `paidQuantityBu` after
  drying/shrink.
- **F-PRICE-3** (`lat.md/tool-domains.md#Ignored argument policy`;
  `input-schema-fallbacks.ts:1199`): the migration union is only "provisionally
  honoured" in the default mode; strict schemas narrow it but are opt-in.
- **F-REPORT-1** (`engine/market-rhythm.ts:234–237`; `engine/markets.ts:81–97`;
  `engine/marketing-plan.ts:106–124`): the Night report replaces the day's
  close-history row with post-report prices, and forecast calibration reads that
  history.

## Non-findings (checked, no defect)

- The bid is anchored to a real close or the canonical lot quote, bounded to
  ±2%, deterministic, unit-aware, and rejects ornamentals.
- Weight advice is a real threshold ladder, not a constant; the herd path reads
  persisted weight and ignores caller weight.
- `place_limit_order` moves no cash; `settleLimitOrdersNight` is wired into the
  live Night tick and posts a balanced ledger entry, consumes the lot, writes a
  notice and moves buyer standing.
- `sell_spot` rejects the documented caller price aliases; `settle_elevator`
  echoes its ignored price args; the Night limit fill executes at the engine
  quote.
- `send_to_processing` books a receivable that `settleDueProcessing` turns into
  cash on the pickup day.
- Report steps are idempotent per `<report>@<year>` and bounded by
  `appliedReports` invariants.
