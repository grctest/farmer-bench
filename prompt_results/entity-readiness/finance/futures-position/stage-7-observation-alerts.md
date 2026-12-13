# Stage 7 - Observation and alerts

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Surfaces

1. `get_futures_positions` (`registry/quotes.ts`): per position it publishes the persisted
   fields (including `marginCallDeadlineDay`/`marginCallYearIndex` when present), the engine
   `markCents`, `unrealizedPnlCents`, `initialMarginAtMarkCents` and a mark-based
   `maintenanceFloorCents` from `futuresMaintenanceFloorCents` (standing uplift included).
   `marginBasis: 'mark'`, `enablingTool: 'close_position'`. This confirms FUT-01 resolved.
2. `get_futures_curve` (`registry/quotes.ts`): term structure with spot and per-delivery-day
   quotes from the same `futuresQuoteCents`, `enablingTool: 'buy_futures'`. A non-bushel crop
   returns the named bushel-only rejection.
3. `buildObservation` market slice (`src/farmbench/engine/observe-views.ts`): up to
   `SALES_SLICE_LIMIT` futures rows sorted by id with mark, unrealized, margin and a
   `marginCallRisk` boolean.
4. `namedDeadlines` (`observe-alerts.ts`): `futures:expiry:<id>` with enabling
   `close_position`.
5. Margin-call notice (`market-system.ts#enforceFuturesMaintenance`): a `MARGIN_CALL` notice
   with the cure day and `deposit_futures_margin`.

## Gaps

- **FUT-05 (Medium)**: the observation slice computes `maintenanceFloor` as
  `entryPriceCents * quantityBu * FUTURES_MAINTENANCE_MARGIN_RATE`, ignoring the current mark
  and the standing uplift, while `get_futures_positions` and the Night enforcement use
  `futuresMaintenanceFloorCents(state, position, markCents)`. The slice can report
  `marginCallRisk: false` while the enforcement floor is breached (or vice versa). The row
  also reports the **total** margin ledger balance as `marginAssetCents` on every position
  row, which can be misread as that position's margin.
- **FUT-10 (Low)**: the observation row's `enablingTool` is `buy_futures` even for an open
  position, where the actionable tools are `close_position` or `deposit_futures_margin`.
- The margin-call cure deadline is disclosed on `get_futures_positions` (spread) and in the
  notice, but it is not a `namedDeadlines` entry, so the deadlines list only shows expiry.
  The observation slice does not carry it. This is agent friction, folded into FUT-06.
- A hidden covenant breach or margin call: the margin call is noticed; covenant state is
  disclosed through the finance/lender surfaces, not hidden.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Readout is mark-based with standing uplift | `registry/quotes.ts#getFuturesPositions` | source-verified |
| Observation slice floor uses entry price | `observe-views.ts` lines ~980-996 | source-verified |
| Expiry deadline is named | `observe-alerts.ts#namedDeadlines` | source-verified |
| Margin call notice names the cure tool | `market-system.ts#enforceFuturesMaintenance` | source-verified |

## Verdict

Partially functional: the primary readout discloses the position, terms, floor and deadline,
but a second observation surface disagrees with the settlement authority and points at the
wrong enabling tool.
