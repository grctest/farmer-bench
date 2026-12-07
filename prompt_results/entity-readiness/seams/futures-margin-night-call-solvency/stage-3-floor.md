# Stage 3 - Floor

Verdict: **fully functional at source level**, with a year-boundary defect.

`futuresMaintenanceFloorCents` is standing-aware and a call is raised only when
equity is below the floor.

## Evidence matrix

| Item | Value |
| --- | --- |
| Floor authority | `futuresMaintenanceFloorCents` `src/farmbench/engine/market-system.ts:1110` |
| Formula | `round(notional * _MAINTENANCE_MARGIN_RATE * standingFactor)`, standing from `getReputationScore(state, COUNTERPARTY.processor)` (`:1115-1118`) |
| Maintenance rate | `_MAINTENANCE_MARGIN_RATE` -> `FUTURES_MAINTENANCE_MARGIN_RATE` 0.06 (`markets.ts:133`, `:147`) |
| Equity | `position.marginCents + unrealized` (`market-system.ts:1239`) |
| Trigger | `equity < floor` (`:1240-1241`) |
| Cure window | `FUTURES_MARGIN_CURE_DAYS` 3, `FUTURES_MARGIN_ENABLING_TOOL` (`market-system.ts:1122-1123`) |
| Call state | `marginCallDeadlineDay`, `marginCallYearIndex` (`markets.ts:118-121`) |
| Evidence class | source-verified |

## Trace

1. Notional is the live mark times quantity; the floor widens when processor
   standing is below the neutral 50 (`market-system.ts:1116-1118`).
2. If equity is at or above the floor, the position is skipped (`:1241`).
3. On first breach the deadline is stamped `clock.day + 3` and a `MARGIN_CALL`
   notice with `enablingTool: deposit_futures_margin` is emitted
   (`:1247-1275`).
4. Overdue is `yearIndex !== marginCallYearIndex || day >= deadline`
   (`:1242-1245`). Because the deadline is not clamped to 365, a call on day 364
   gets deadline 367 and is treated as overdue on day 1 of the next year - one
   or two nights, not three. Recorded as FMN-01.
5. When overdue, the position is liquidated with balanced entries (`:1279-1311`).
