# Findings and fixes

Verdict: **PARTIAL** — the limit-order fill settles real cash, inventory and
buyer standing, but the order surface is unsafe for an agent and the crop
base-price provenance surface is declared without register backing.

Evidence rules used here: every finding cites a file/symbol pair with its
live-caller chain, or a fixed-seed probe recorded below. No tests were run
(operator constraint). Probes were inline `bun -e` calls on
`createRun({seed:'1'})`; no 365-day runs and no test harness.

| Id | Severity | Finding |
|----|----------|---------|
| F01 | High | `place_limit_order` allocates scheduled ids from array length → duplicate ids → invariant crash |
| F02 | High | Resting limit orders cannot be cancelled, and visibility is capped/pruned |
| F03 | High | Crop base prices are outside the provenance register chain (untracked estimate/low) |
| F04 | Medium | Observation `crossing` flag disagrees with the Night fill quote in both directions |
| F05 | Medium | Negative `quantity` is accepted and becomes a whole-lot sale |
| F06 | Medium | Default expiry is today, and `dueYearIndex` is never stamped |
| F07 | Medium | Order with no product/lot sells `saleable[0]`; unknown lot ids are accepted |
| F08 | Medium | A partial fill deletes the unfilled remainder of the order |
| F09 | Medium | No stop-order surface exists despite the limit/stop framing |
| F10 | Medium | Register enforcement gaps: provisional validation has no production caller |
| F11 | Medium | `BASE_PRICES_CENTS` has no production caller; seasonal profiles are untracked literals |
| F12 | Low | `parkedOrders.enablingTool` names the creating tool, not a resolving one |
| F13 | Low | Market quote unit derives from literal profiles, not catalog `base_price.unit` |
| F14 | Low | No fixed-seed 365-day artifact demonstrates a limit fill |
| F15 | Low | Provenance gap report is not expressible in the provider schema |
| F16 | Low | The market notice daily cap can silently drop limit-order lifecycle notices |
| F17 | Low | Undeclared price aliases on `place_limit_order` are silently ignored |

---

## F01 (High) Duplicate scheduled ids crash the Night close

**Evidence.** `src/farmbench/tools/registry/markets.ts#marketsToolEntries`
(`place_limit_order`), line 410:
`id: \`SCHED-${state.scheduled.length + 1}\``.
Scheduled items are removed by many live systems, e.g.
`src/farmbench/engine/market-system.ts#settleLimitOrdersNight` line 1827,
`src/farmbench/engine/input-market.ts` line 1116,
`src/farmbench/engine/finance/obligations-night.ts` line 550,
`src/farmbench/engine/lease-engine.ts` line 1136. Uniqueness is enforced by
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`
(`assertUnique(state.scheduled…)`, lines 1398–1401), reached from
`src/farmbench/engine/facade.ts#endPhase` on the Night close.

**Probe P1 (fixed seed 1).**

```
seed=1 opening scheduled items: 0
place_limit_order: OK allocated id = SCHED-2
invariants: THROW -> state contains duplicate scheduled item IDs
```

**Impact.** A mid-season agent that has any other scheduled item can crash its
attempt with a harness error simply by placing a limit order.

**Fix.** In `place_limit_order`, allocate from a persisted high-water mark
(`src/farmbench/core/ids.ts#uniquePrefixedId`/`#nextSequenceAfter` or a
`scheduledIdSequence` on state) or scan the highest existing `SCHED-`
suffix; never use `scheduled.length`.

---

## F02 (High) Resting orders cannot be cancelled and can become invisible

**Evidence.** No registered tool removes a `kind: 'limit_order'` item. The
markets tool names are at `src/farmbench/tools/registry/markets.ts` lines
297, 359, 378, 437, 681, 700, 912, 1141, 1297, 1384, 1418, 2023, 2088, and
`manage_markets` supports only `enable`/`calendar`/`bid`/`weight`
(`src/farmbench/tools/registry/market-rhythm.ts`, lines 63–270). The only
read is the sales slice, capped at `SALES_SLICE_LIMIT = 4`
(`src/farmbench/engine/observe-views-slices.ts`, line 41) and pruned to a
900-character budget with `parkedOrders` eighth in
`SALES_SLICE_PRUNE_ORDER` (lines 48–69), applied by
`boundSalesSlices` from `src/farmbench/engine/observe-views.ts` line 2038.
`get_upcoming_obligations` explicitly excludes parked limit orders
(`src/farmbench/tools/registry/finance.ts`, line 1136).

**Impact.** An agent can hold live orders it can neither see nor cancel; a
mistyped limit or quantity (F05) is uncorrectable until it expires or fills.

**Fix.** Add `cancel_limit_order` (or a `cancel` action on
`place_limit_order`) to `marketsToolEntries` that removes the scheduled item
by id and emits a stable notice; make it the parked order's `enablingTool`;
raise parked orders in the prune order or add a dedicated read tool.

---

## F03 (High) Crop base prices are outside the provenance register chain

**Evidence.** `src/farmbench/engine/scenario.ts#buildStartingState` lines
643–670 feed `crop.base_price.amount_cents` with provenance id
`catalog:<crop>#provenance.economics` into `createMarketState` (line 781).
Every priced crop file carries `provenance.economics = estimate/low`
(e.g. `src/farmbench/catalog/data/crops/corn.json`). Neither
`src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` nor
`src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` contains a crop
base-price row, and `src/farmbench/catalog/evidence-status.ts#evidenceStatusFor`
returns `untracked` for the provenance id.

**Probe P6 (fixed seed 1).**

```
seed=1 live corn quote: 460 cents
corn provenance: catalog:corn#provenance.economics | confidence: low
PROVISIONAL_REGISTER price rows: []
SOURCE_REGISTER price rows: []
evidenceStatusFor(catalog:corn#provenance.economics): untracked
fish provisional row: 500
fish source row present: true
```

**Impact.** The number that opens the market, values growing crops, prices
harvest lots and anchors contracts/premiums is an unsourced estimate. Only the
fish price is fully backed ([[marketing-channels#Fish price catalog authority]]).

**Fix.** Register one constant per crop base price in both registers, add it
to `REQUIRED_SOURCE_CONSTANT_IDS`, and add a `CALIBRATION_BANDS` entry (the
`fish-cents-per-lb` pattern); or bind `provenance.economics` to a register id
and fail catalog assembly when it is not registered.

---

## F04 (Medium) Observation crossing disagrees with the fill quote

**Evidence.** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
lines 1468–1490: `crop = item.productId ?? ''` and
`engineQuoteCents = marketPrice(...)` (base market price, no grade, standing,
book-value floor, and no lot resolution). The fill uses
`spotQuoteForLot(next, lot.id, COUNTERPARTY.elevator)` at
`src/farmbench/engine/market-system.ts#settleLimitOrdersNight` lines
1734–1738.

**Probes P3a/P3b (fixed seed 1, 1,000 bu US No. 2 corn, book 400c).**

```
A lot-only 350c  observation.crossing= false engineQuote= 0  | Night filled= true
B corn 450c      observation.crossing= true  engineQuote= 460 | Night filled= false
```

**Impact.** An agent can under-wait (order fills although the board said no)
or over-wait (board says crossing but the order never fills).

**Fix.** Resolve the order's lot (`inventoryLotId`, else first lot for
`productId`) and use `spotQuoteForLot(...).priceCentsPerUnit` for
`engineQuoteCents`; derive `cropId` from the lot when the order names only a
lot.

---

## F05 (Medium) Negative quantity becomes a whole-lot sale

**Evidence.** `place_limit_order` reads `quantity` via `numberArg`
(`src/farmbench/tools/registry-types.ts#numberArg`, lines 405–412, accepts any
finite number) and stores it only when `parkedQuantity > 0`
(`markets.ts`, line 417). At Night, `fillQuantity` falls back to
`item.quantity ?? lot.quantity` (`market-system.ts`, line 1752).

**Probe P4 (fixed seed 1).**

```
placed quantity=-5 -> OK null
Night filled: Limit order SCHED-1 filled 1000 corn at the authoritative spot quote 400c (limit 1c)
lot remaining: removed
```

**Impact.** A typo (or an agent trying to reduce an order) liquidates the
entire lot.

**Fix.** Reject `quantity <= 0` with `VALIDATION_ERROR` in
`place_limit_order` before appending the item.

---

## F06 (Medium) Default expiry is today; the year is not stamped

**Evidence.** `markets.ts` line 411:
`dueDay: numberArg(input, 'expiresDay', state.clock.day)` and no
`dueYearIndex`. `market-system.ts` lines 1739–1742 compute due from
`item.dueYearIndex ?? clock.yearIndex`.

**Probe P5 (fixed seed 1).**

```
no expiresDay -> dueDay: 1 clock day: 1
same-night expiry notice: Limit order SCHED-1 expired unfilled at the morning close
```

**Impact.** The default call creates an order that dies at the same Night
close; with an explicit day the order is re-interpreted in each new year
instead of expiring at the end of the intended one.

**Fix.** Require `expiresDay` (or default to a multi-day horizon) and persist
`dueYearIndex: state.clock.yearIndex`.

---

## F07 (Medium) First-lot fallback and unvalidated lot ids

**Evidence.** `place_limit_order` accepts an unknown `inventoryLotId`
without lookup failure (`markets.ts`, lines 399–405 use `find` but only block
on a found lot), and `settleLimitOrdersNight` selects
`item.productId === undefined ? saleable[0] : undefined`
(`market-system.ts`, lines 1721–1730).

**Impact.** An order with no attribution sells the first bushel lot in
inventory order, which may be an unrelated crop; an unknown lot id is accepted
and then silently expires.

**Fix.** At placement, require `productId` or a resolvable `inventoryLotId`
(`UNKNOWN_ID` with `enablingTool: get_inventory` otherwise); remove the
`saleable[0]` branch.

---

## F08 (Medium) Partial fills discard the remainder

**Evidence.** `fillQuantity` is capped by the unreserved lot quantity
(`market-system.ts`, lines 1743–1753), but a successful fill removes the
order unconditionally (lines 1824–1829).

**Impact.** A 500 bu order against 200 bu available sells 200 bu and drops the
other 300 bu of intent with no follow-up item.

**Fix.** After a fill, write back the order with
`quantity = (item.quantity ?? fillQuantity) - fillQuantity` when positive;
delete only when exhausted.

---

## F09 (Medium) No stop-order surface

**Evidence.** A search of `src/farmbench` for `stop_order`/`stopLoss`/
`trailing` finds no order kind, tool or engine helper; the only order kind is
`limit_order` (`market-system.ts`, line 1686; `observe-views.ts`, line 1469).

**Impact.** The "limit/stop" price surface in the audit framing is only half
implemented; an agent cannot express downside protection.

**Fix.** Either register a `stop_order` kind settled from the same Night
close with an explicit trigger direction (and observation/notice handling),
or remove stop language from the product surface.

---

## F10 (Medium) Register enforcement gaps

**Evidence.** `src/farmbench/catalog/provisional.ts#assertProvisionalRegister`
(lines 940–953) has only test callers
(`tests/unit/v6-counterfactual-docs.test.ts:41`,
`tests/unit/catalog/source-register.test.ts:119`).
`assertProvisionalCoverage` (lines 970–981) is called only from
`scripts/calibration-report.ts` lines 1264–1269, never from
`src/farmbench/catalog/loader.ts#buildCatalogBundle` (which only asserts the
source register, lines 357–369).

**Impact.** A season runs with incomplete or duplicate provisional coverage,
and no gate names the missing constant.

**Fix.** Call `assertProvisionalRegister(PROVISIONAL_REGISTER)` and
`assertProvisionalCoverage(...)` inside `buildCatalogBundle`.

---

## F11 (Medium) Dead `BASE_PRICES_CENTS` and untracked seasonal profiles

**Evidence.** `src/farmbench/engine/markets.ts#BASE_PRICES_CENTS`
(lines 458–464) has no production caller — repo-wide references are its own
file and tests (`tests/unit/engine/enh-slice-07b.test.ts`, lines 76–87;
`tests/unit/engine/p0-markets-core-integrity.test.ts`, line 120); it is not in
the public barrels or `api-manifest.json`. The live fallback is
`DEFAULT_PRICE_PROFILES` (lines 339–449), used by `createMarketState`
(lines 488–506) and `seasonalMarketFactor` (lines 541–565); peak days are never
catalog-overridden even though `scenario.ts` overrides base prices.

**Impact.** Two tables hold the same numbers, one dead; the seasonal price path
(4% pre-harvest premium, 10% harvest discount) has no provenance at all.

**Fix.** Remove `BASE_PRICES_CENTS` (or make it the single literal source and
derive the profiles from it), and move peak days into the crop catalog with a
provenance tag.

---

## F12 (Low) Misleading parked-order enabling tool

**Evidence.** `observe-views.ts` line 1487 sets
`enablingTool: 'place_limit_order'` for orders that are already placed. There
is no resolving tool (F02).

**Fix.** After adding a cancel action, report it here; otherwise omit the
field.

---

## F13 (Low) Quote unit derives from literal profiles

**Evidence.** `src/farmbench/engine/markets.ts#marketPriceUnit` (lines
320–332) prefers `profiles[key]?.unit`; defaults have no unit for potato
(catalog `cwt`), alfalfa/sugar beet (`t`), dry bean/pumpkin (`lb`), so the
engine reports `bu`. Consumers: `marketPriceForLot` (flower enterprise),
`counterpartySalePriceCents` (`market-system.ts`, line 1454),
`market-channels.ts` line 1150, `market-rhythm.ts` line 116,
`info-economy.ts` line 1332. `marketLotUnitMatches` (lines 666–671) has no
caller.

**Fix.** Persist `unit` into each market profile from `crop.base_price.unit`
when `scenario.ts` supplies base prices, and remove or use
`marketLotUnitMatches`.

---

## F14 (Low) No fixed-seed 365-day evidence of a limit fill

**Evidence.** `docs/reference/scripted-year-baseline.json` contains no
`LIMIT_ORDER` notice; `tests/golden/canary-hashes.ts` is a 24-tick no-op.
The scripted `limit_order_fill` scenario (`src/farmbench/runner/scripted.ts`,
lines 735–743) is asserted to move zero target value
(`tests/unit/runner/p0-driver-evidence.test.ts`, lines 75–83) and is excluded
from `SALES_MECHANIC_CORE_SCENARIOS` (`scripted.ts`, lines 62–65). The only
cash-moving evidence is the direct unit test
`tests/unit/engine/p0-markets-core-integrity.test.ts` lines 282–339.

**Fix.** Add a scripted/reference scenario that actually fills a limit order
and assert positive value flow; commit a bounded artifact with a
`LIMIT_ORDER_FILLED` notice and its cash delta.

---

## F15 (Low) Provenance gap report is undiscoverable

**Evidence.** `src/farmbench/tools/registry/observe.ts` lines 323–329 read
`includeProvenanceGapReport`, but the key is absent from
`src/farmbench/tools/input-schema-fallbacks.json` `"get_observation":[...]`.

**Fix.** Add the key to `TOOL_ARG_KEYS_BY_NAME` for `get_observation` (and the
fallback JSON) so a model can request it.

---

## F16 (Low) Notice cap can drop limit-order lifecycle evidence

**Evidence.** `src/farmbench/engine/market-rhythm.ts#MARKET_NOTICE_DAILY_LIMIT`
is 24 (line 89), enforced by `appendBoundedMarketNotices` (lines 108–130),
which silently skips notices past the cap. Limit fill/reject/expiry notices
all run through it (`market-system.ts`, lines 1695, 1768, 1801, 1813).

**Fix.** Prioritise limit-order lifecycle notices, or surface a
`marketNoticesDropped` count so evidence loss is visible.

---

## F17 (Low) Undeclared price aliases silently ignored

**Evidence.** `place_limit_order` reads only `priceCents` (`markets.ts`, line
413). The dispatch schema for generated tools is not closed
(`src/farmbench/tools/registry.ts#validationSchemaFor`, lines 260–279), and
`src/farmbench/runner/tool-validation.ts#unsupportedToolArgs` (lines 134–160)
skips keys absent from the provider schema (line 151). A caller sending
`price_cents`/`price` is neither honoured nor echoed; the order keeps limit 0
and can only expire.

**Fix.** Echo supplied `IGNORED_SALE_PRICE_ARGS` (other than `priceCents`) in
the result `ignoredArgs`, or reject them as `sell_spot` does.
