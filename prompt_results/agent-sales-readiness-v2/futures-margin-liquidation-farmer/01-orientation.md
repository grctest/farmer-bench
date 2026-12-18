# Stage 1 — Orientation

Can the agent see the futures tools, its margin balance and its cash before opening a
position?

## What the docs promise

`lat.md/marketing-channels.md` and `lat.md/events-markets.md` describe futures as a
hedge opened, marked and closed through the public tool surface, priced from engine
state. `lat.md/finance.md` says the ledger's `margin` account is the futures margin
asset, and `lat.md/tools.md` says observations project farm truth (cash, positions,
payable wall) without leaking operator-only state.

## What the code does

`availableToolsForState` (`src/farmbench/tools/registry.ts#availableToolsForState`)
exposes the futures group in every interactive phase. A seed-1 probe of a fresh run
printed:

```
morning   => buy_futures, close_position, deposit_futures_margin, get_futures_curve,
             get_option_contracts, get_futures_positions, get_options, open_option,
             settle_option, roll_futures
afternoon => (same)
evening   => (same)
night     => deposit_futures_margin, get_futures_curve, get_option_contracts,
             get_futures_positions, get_options, open_option, settle_option, roll_futures
```

Reads available before a position exists:

- `get_futures_curve` (`src/farmbench/tools/registry/quotes.ts#getFuturesCurve`,
  order 74.3, phase `*`) returns spot and term-structure quotes with
  `enablingTool: 'buy_futures'`.
- `get_futures_positions` (`src/farmbench/tools/registry/quotes.ts#getFuturesPositions`,
  order 75, phase `*`) returns an empty book before opening.
- `get_nav_breakdown` publishes the `margin` bucket
  (`src/farmbench/tools/registry/observability.ts`, line 1417: `margin: nav.margin ?? 0`).
- The observation's `marketPositions` slice appears only once a position exists
  (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, lines
  1368–1424), but it carries `marginAssetCents`, `equityCents`,
  `maintenanceFloorCents`, `marginCallAmountCents` and `marginCallRisk` once it does.
- `hedge_futures` is a published profit opportunity pointing at `buy_futures`
  (`src/farmbench/engine/profit-opportunities.ts`, line 288).
- Cash is on the core finance summary and in `get_observation`.

## What works

- The tools are exposed before any position exists, in the phases where they can act.
- Margin and cash are both readable: cash from finance/observation, margin from the NAV
  breakdown and the position slice.
- `buy_futures` rejection paths name an enabling tool: `INSUFFICIENT_FUNDS` returns
  `enablingTool: 'borrow_operating_line'` with `requiredCents`
  (`src/farmbench/tools/registry/markets.ts#buy_futures`).

## What is broken or misleading

1. **`get_futures_curve` advertises `days` but reads `deliveryDays`, and `deliveryDays`
   is not in the provider schema.** The handler reads only `input['deliveryDays']`
   (`quotes.ts#getFuturesCurve`), yet the provider surface is
   `["crop_id","days","fromDay","limit","structure_id","toDay","yearIndex","zone_id"]`.
   `validateToolArgs` rejects `deliveryDays` with
   `/ : must NOT have additional properties`, while `days` (typed as a number),
   `fromDay`, `toDay`, `limit`, `yearIndex`, `zone_id` and `structure_id` validate and are
   silently ignored. The agent can only get the six default delivery days.
   (See F5.)
2. **The curve has no unit and no contract year.** Rows are
   `{crop, deliveryDay, quoteCents}` with no `unit`, and `spotCents` has no unit. For
   sunflower (`marketPriceUnit` = `lb`), hay/silage (`kg`) and livestock the number is
   not per bushel, but the tool is the futures board. A delivery day behind today prices
   next year's contract through `futuresQuoteCents` without saying so. (See F6.)
3. **`get_futures_positions` always points at `close_position`**, even with an empty
   book or an active margin call where `deposit_futures_margin` is the curing action
   (`quotes.ts#getFuturesPositions`, line 715). (See F15.)
4. **The observation slice points at `buy_futures` for positions already open**, including
   rows with `marginCallRisk: true` (`observe-views.ts`, line 1422). (See F16.)

## Fix

- Give `get_futures_curve` a closed hand-written schema `{cropId|crop, deliveryDays?}`
  and drop the generic read filters it does not read; or add `deliveryDays` to
  `READ_ARG_ALLOWLIST` and make the handler read `days` as an alias.
- Add `unit: marketPriceUnit(crop, market.priceProfiles)` and
  `expiryYearIndex` to each curve row and to `spotCents`.
- Make `enablingTool` state-dependent: `deposit_futures_margin` when
  `marginCallRisk`, `close_position` when a position exists, `buy_futures` when flat.
