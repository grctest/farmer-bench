# 01 — Orientation

Can an agent see futures tools, margin balances and cash before opening a position?

## What works

- The public registry exposes the complete futures surface: `get_futures_curve`, `get_futures_positions`, `buy_futures`, `close_position`, `deposit_futures_margin` and `roll_futures` (`availableToolsForState` in the probe; `src/farmbench/tools/registry/markets.ts:1601`, `:1759`, `:1846`; `src/farmbench/tools/registry/quotes.ts:148`, `:709`).
- Cash and NAV are immediately visible: `get_observation` returns `cashCents`, `finance.cashCents` and `finance.navCents`. The seed-1 probe opens with `cashCents: 10000000`, `debtCents: 0`, `navCents: 22143014`.
- `get_futures_curve` returns the live close (`spotCents: 460`) plus six term-structure quotes and an `enablingTool: 'buy_futures'` link, so the agent can price a hedge before opening it (`src/farmbench/engine/markets.ts#futuresQuoteCents`, `src/farmbench/tools/registry/quotes.ts#getFuturesCurve`).
- After a position exists, `get_futures_positions` returns each position with mark, unrealized P&L and `maintenanceFloorCents`, and `enablingTool: 'close_position'` (`src/farmbench/tools/registry/quotes.ts#getFuturesPositions`).
- A margin call is discoverable from the `MARGIN_CALL` notice, which names `deposit_futures_margin` as its enabling tool (`src/farmbench/engine/market-system.ts#enforceFuturesMaintenance`).

## What is broken or missing for an AI agent

1. **The default observation prunes the futures position slice.** `buildSalesObservationSlices` builds `slices.marketPositions` with margin, unrealized P&L, maintenance floor, `marginCallRisk`, the amount due and the deadline (`src/farmbench/engine/observe-views.ts:1846`), but `boundSalesSlices` applies a hard 900-character budget and prunes `marketPositions` near the top of the prune order (`src/farmbench/engine/observe-views-slices.ts:116`, `:119`, `:164`). In the probe:
   - `OBSERVATION_AFTER_OPEN` with four open positions returned `marketPositions: null`.
   - `MARGIN_CALL_OBSERVATION` while two positions were below maintenance likewise returned `marketPositions: null`.
   - Calling `buildSalesObservationSlices(state, false)` directly returns the slice, so it is a budget-prune, not a missing builder.
2. **`get_futures_positions` on an empty book advertises the wrong enabling tool.** It returns `{positions: [], enablingTool: 'close_position'}`; an agent cannot close nothing. It should point to `buy_futures` when the book is empty.
3. **`get_futures_curve` rejects the handler's own arguments.** The handler reads `crop`/`cropId` and `deliveryDays`, but the dispatcher schema only declares `crop_id` (and `days`, which the handler ignores). The probe:
   - `{ crop_id: 'corn' }` → `OK`
   - `{ crop: 'corn' }` → `VALIDATION_ERROR` (`must NOT have additional properties`)
   - `{ crop_id: 'corn', deliveryDays: [60, 120] }` → `VALIDATION_ERROR`
   The agent cannot request specific delivery days through the public tool, despite `futuresQuoteCents` supporting any day.
4. **Margin calls are absent from the deadline/payable surfaces.** `get_upcoming_obligations` and `Observation.deadlines` list `futures_expiry:<id>` pointing at `close_position` (`src/farmbench/tools/registry/finance.ts:298`), but no `marginCallDeadlineDay` row exists. The only discovery path is the `MARGIN_CALL` notice and the (pruned) observation slice.

## Fixes

- Add `marketPositions` to `SALES_SLICE_FLOOR` in `src/farmbench/engine/observe-views-slices.ts`, or emit a compact prefix (`id`, `marginCents`, `unrealizedCents`, `maintenanceFloorCents`, `marginCallRisk`, `marginCallDaysLeft`) outside the budgeted slice.
- In `src/farmbench/tools/registry/quotes.ts#getFuturesPositions`, derive `enablingTool` from `positions.length === 0 ? 'buy_futures' : 'close_position'`.
- Align the generated schema for `get_futures_curve` with the handler (`crop`/`cropId`/`crop_id`, `deliveryDays`) and remove the unused `days` declaration.
- Add an `add('futures_margin_call:<id>', deadlineDay, 'deposit_futures_margin')` row in `src/farmbench/tools/registry/finance.ts` for positions carrying a call, with the year-aware deadline.

## Evidence

- Probe: `OPENING`, `OBSERVATION_BEFORE_POSITION`, `FUTURES_CURVE_CROP_ID`, `FUTURES_CURVE_CROP_ALIAS`, `FUTURES_CURVE_DELIVERY_DAYS`, `POSITIONS_BEFORE_OPEN`, `OBSERVATION_AFTER_OPEN`, `MARGIN_CALL_OBSERVATION` in [probes/probe-futures-margin.seed1.out](probes/probe-futures-margin.seed1.out).
- Source: `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`, `src/farmbench/tools/registry/quotes.ts#getFuturesCurve`, `src/farmbench/tools/registry/finance.ts` (deadline builder).
- Docs: `lat.md/marketing-channels.md` (futures curve/positions), `lat.md/finance.md` (Night settlement), `lat.md/events-markets.md#Contracts and futures`.

