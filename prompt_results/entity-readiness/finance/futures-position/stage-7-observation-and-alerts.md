# Stage 7 — Observation and alerts

**Stage verdict: Partially functional (source-verified).**
**Evidence class: `source-verified`.**

There are two observation surfaces for this instrument: the dedicated
`get_futures_positions` read and the `sales.marketPositions` slice inside
`buildObservation`. The dedicated read is complete and engine-derived. The
default observation slice carries the same fields but is pruned by the sales
character budget, and its per-position `enablingTool` is `buy_futures` even for
an open position that is under a margin call.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `get_futures_positions` is read-only, phase `*`, no arguments | source-verified | `src/farmbench/tools/registry/quotes.ts#getFuturesPositions` |
| It recomputes `markCents`, `unrealizedPnlCents`, `initialMarginAtMarkCents`, `maintenanceFloorCents` from live state | source-verified | same; `futuresMarkPriceCents`, `FUTURES_INITIAL_MARGIN_RATE`, `futuresMaintenanceFloorCents` |
| It spreads persisted margin-call deadline fields | source-verified | `...position` includes `marginCallDeadlineDay`, `marginCallYearIndex` |
| It always advertises `enablingTool: 'close_position'`, even with no positions | source-verified | same return object (**FUT-13**) |
| `buildObservation` includes the futures slice via `buildSalesObservationSlices` | source-verified | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`; `observe.ts#buildObservation` |
| The slice exposes margin, equity, floor, coverage, call amount, risk, days left, carry, liquidation price, worst-case loss, expiry | source-verified | `observe-views.ts#buildSalesObservationSlices` |
| The slice's per-position `enablingTool` is `buy_futures` | source-verified | same (**FUT-14**) |
| The slice is pruned by the sales character budget by default | source-verified | `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER` includes `marketPositions`; `#SALES_SLICE_FLOOR` does not; budget 900 (**FUT-08**) |
| Expiry deadline is published with absolute year | source-verified | `observe-alerts.ts#namedDeadlines` pushes `futures:expiry:<id>` using `expiryYearIndex` |
| `MARGIN_CALL` notice is emitted with `deposit_futures_margin` as enabling tool | source-verified | `market-system.ts#enforceFuturesMaintenance` |
| `MARGIN_CALL` and `MARGIN_LIQUIDATION` codes are not in the notice alert-summary map | source-verified | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` has no entry; the notice itself carries `enablingTool` for `MARGIN_CALL` |
| Every published enabling tool name resolves to a live registered tool | source-verified | `noticeEnablingTool` → `resolveEnablingTool` → `validateRegisteredToolReference` |
| Cross-year futures expiry appears in `namedDeadlines` | source-verified | post-remediation note FUT-02; re-verified at `observe-alerts.ts#namedDeadlines` (not re-reported) |

## End-to-end trace

| Layer | Exact tool / symbol | Behavior | Evidence |
|---|---|---|---|
| Public read | `get_futures_positions` | Position book with engine mark/floor/call fields | source-verified |
| Public read | `get_futures_curve` | Term structure; schema defect FUT-05 | source-verified |
| Public read | `get_futures_positions.enablingTool` | `close_position` even on empty book | source-verified |
| Observation slice | `observe-views.ts#buildSalesObservationSlices` → `sales.marketPositions` | Per-position risk and next tool | source-verified |
| Budget | `observe-views-slices.ts#boundSalesSlices` | Deletes `marketPositions` before floor slices when over 900 chars | source-verified |
| Alerts | `state.notices` | `MARGIN_CALL` (with `deposit_futures_margin`), `MARGIN_LIQUIDATION`, `FUTURES_EXPIRY_SETTLED` | source-verified |
| Deadlines | `observe-alerts.ts#namedDeadlines` | `futures_expiry` with absolute year and `close_position` | source-verified |
| Opportunities | `profit-opportunities.ts#visibleProfitOpportunities` | `hedge_futures` opportunity names `buy_futures` | source-verified |
| Notice cap | `observe-views.ts` actionable-first notice slice (100) | Keeps actionables; margin call carries enabling tool so it is in the actionable set | source-verified |

## Agent experience

- Before opening: `get_futures_curve` gives quotes; the `hedge_futures`
  opportunity names `buy_futures`. The curve schema defect (FUT-05) makes the
  natural `{crop, deliveryDays}` call a `VALIDATION_ERROR`; `{cropId}` works.
- While open: `get_futures_positions` shows mark, unrealized P&L, floor,
  margin and any call deadline; the default observation may not show the slice
  when other sales data fills the 900-char budget (FUT-08).
- Under a call: the `MARGIN_CALL` notice (when reached via the notice slice)
  names `deposit_futures_margin`, with the deadline in its message. The
  per-position desk tool points to `buy_futures` instead (FUT-14).
- At expiry: the `futures_expiry` deadline names `close_position`; the Night
  pass auto-settles regardless.

## Stage findings

- **FUT-08 (Medium):** default observation prunes `marketPositions`, hiding
  active margin-call risk.
- **FUT-13 (Low):** `get_futures_positions` advertises `close_position` even on
  an empty book (and never advertises `deposit_futures_margin` for a position
  with a call).
- **FUT-14 (Low):** the observation's per-position `enablingTool` is
  `buy_futures` for every open position, including one under a margin call.
- (Not re-reported: FUT-02 cross-year expiry, already fixed in `namedDeadlines`.)
