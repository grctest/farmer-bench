# Stage 7 - Observation and alerts

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Position readout | `get_futures_positions` spreads the position, mark, P&L, floor, expiry | `tools/registry/quotes.ts:653-701` | source-verified |
| Readout enabling tool | always `close_position` | `quotes.ts:691-698` | source-verified |
| Margin-call notice | `MARGIN_CALL` with `enablingTool: deposit_futures_margin` | `engine/market-system.ts:1263-1275` | source-verified |
| Notice enabling map | `OPTION_MARGIN_CALL: 'get_options'`; **no `MARGIN_CALL` entry** | `engine/observe-alerts.ts:3322` (map span `:3280-3359`) | source-verified |
| Liquidation notice | `MARGIN_LIQUIDATION` | `market-system.ts:1300-1309` | source-verified |
| Deadline wall | expiry only | `observe-alerts.ts:583-590` | source-verified |
| Observation view | futures view consumes positions and marks | `engine/observe-views.ts` (futures view) | source-verified |

## Trace

The position readout discloses the position, mark, unrealized P&L, maintenance floor and expiry from live state. An open margin call is visible through the spread `marginCallDeadlineDay`, but the readout's `enablingTool` is `close_position`, not `deposit_futures_margin`. The notice itself is specific and names the cure tool. The notice-code map, which other views use to attach an enabling tool to a code, has no `MARGIN_CALL` entry even though it has `OPTION_MARGIN_CALL`. The margin-call deadline is also absent from `namedDeadlines`.

## Stage verdict

**Partially functional.** State is disclosed, but the margin call is not consistently surfaced with its cure tool and deadline (finding FUT-01).
