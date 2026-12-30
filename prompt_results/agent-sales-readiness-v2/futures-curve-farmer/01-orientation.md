# 01 — Orientation

**Question:** can the agent see contract expiries and any curve quotes before
entering a futures position?

**Verdict:** **Partially working.** The dedicated read tools are discoverable and
the curve is live, but the default observation carries neither the curve nor the
open futures book, and the curve's `crop` / `deliveryDays` arguments are blocked
by its generated schema.

## Design intent

`lat.md/events-markets.md` (`Contracts and futures`) says every curve row is the
same `futuresMarkPriceCents` quote the Night marks and `close_position` settles,
and that a delivery day behind the current day prices next year's contract in
both `get_futures_curve` and `buy_futures`. `lat.md/marketing-channels.md`
requires the marketing observation to point an agent at the enabling tool for
its price signals, and `lat.md/tool-catalog.md` describes `quotes.ts` as the
read-only discovery surface (including futures curves) that must never create a
second price authority.

## Source trace

- Tools are registered in `src/farmbench/tools/registry/quotes.ts`
  (`get_futures_curve` at `getFuturesCurve`, `get_futures_positions` at
  `getFuturesPositions`) and `src/farmbench/tools/registry/markets.ts`
  (`buy_futures`, `close_position`, `deposit_futures_margin`) plus
  `src/farmbench/tools/registry/advanced-systems.ts` (`roll_futures`).
- `get_futures_curve` prices each requested day with
  `src/farmbench/engine/markets.ts#futuresQuoteCents`, using
  `asOfDay = state.clock.day` and allowing the year-boundary shift inside the
  helper.
- The observation slice builder is `src/farmbench/engine/observe.ts#buildObservation`
  → `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, bounded
  by `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`.

## Runtime evidence (seed 1, day 1)

Probe `probes/probe-futures-curve.seed1.ts`:

- `OPENING` — available futures tools are `buy_futures`, `close_position`,
  `deposit_futures_margin`, `get_futures_curve`, `get_futures_positions`,
  `roll_futures`.
- `CURVE_DEFAULT` — `get_futures_curve {crop_id: "corn"}` returns
  `spotCents: 460` and six quotes:
  d30 461, d60 464, d90 470, d120 477, d180 458, d270 447, with
  `enablingTool: "buy_futures"`.
- `CURVE_CROP_ALIAS` — `{crop: "corn"}` returns `VALIDATION_ERROR`
  ("must NOT have additional properties").
- `CURVE_CUSTOM_DELIVERY_DAYS` — `{crop_id: "corn", deliveryDays: [30, 90, 180]}`
  returns `VALIDATION_ERROR`.
- `OBSERVATION_BEFORE_POSITION` — `sales` keys are
  `saleableLots, gradeDiscountLadder, assetSales, elevator`;
  `hasMarketPositions: false`; `hasCurveHint: false`.
- `OBSERVATION_WITH_POSITION` — after opening a position, `sales` is identical
  and `marketPositions: null` (the slice was pruned).
- A separate `get_observation` read shows the bounded `opportunities` list holds
  only 8 entries (`sell_cull, poultry, crop, livestock_processing, herd, health,
  bootstrap_herd, buy_ppe`); `hedge_futures` is not among them.

## What this means

The agent **can** read a term structure on demand: `get_futures_curve` is
registered, read-only, available in all phases (`phase: '*'`) and returns the
live spot plus six expiry quotes with an enabling tool link. The day-boundary
wrap is real (`CURVE_AT_DAY_300`: d30 = 468c, and `BUY_DAY_30_FROM_DAY_300`
stores `expiryYearIndex: 1`).

But orientation is not agentic-ready:

1. The natural `{crop: "corn"}` form and any custom `deliveryDays` are rejected
   before the handler runs (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
   has no per-tool entry for `get_futures_curve`, so it falls back to
   `['action']` plus the generic read keys, which include `crop_id` but omit
   `crop` and `deliveryDays`).
2. The default observation never points at the curve: no slice mentions
   `get_futures_curve`, and the `marketPositions` slice (which does carry
   `expiryDay`, `expiryYearIndex`, `daysToExpiry` and `nightlyCarryCents`) sits
   late in `SALES_SLICE_PRUNE_ORDER` and is dropped by the 900-character budget.
3. When the slice survives, its `enablingTool` is hard-coded to `buy_futures`
   even for an open position that needs `close_position` or `roll_futures`.

## Fixes

- Add an explicit `inputSchema` to `getFuturesCurve.tool` accepting `crop`/`cropId`
  and `deliveryDays` (array of 1..365 integers), or add
  `get_futures_curve: ['crop','crop_id','deliveryDays']` to
  `TOOL_ARG_KEYS_BY_NAME`/`input-schema-fallbacks.json`.
- Add a bounded `futuresCurve` slice (near/deferred quote + `enablingTool:
  'get_futures_curve'`) and promote `marketPositions` into `SALES_SLICE_FLOOR`
  so expiry and margin-call state cannot be pruned.
- Set the open-position `enablingTool` to `close_position` (and expose
  `roll_futures` in the same row) instead of `buy_futures`.
- Surface `hedge_futures` in the opportunity slice for the market-facing persona.

## Evidence classes

- `source-verified` — tool registration, schema generation, observation slices.
- `runtime-dispatcher-probed` — seed 1 probe lines above.

