# Stage 7 — Observation and alerts

**Stage verdict: Partially functional.** The position, terms, engine mark, floor, expiry and enabling tools are disclosed through a dedicated readout, notices, deadlines and a persona slice. The cure-by deadline is missing from the deadline wall (FUT-06), the persona slice is prunable and under-typed (FUT-09), and the curve's day selector is not in its closed schema (FUT-08).

Persona: seed `1`, standard ruleset/scenario, 365-day horizon. All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence class |
|---|---|---|
| Exposed — `get_futures_positions`, `get_futures_curve`, `get_upcoming_obligations` single, read-only, `*` phase | Pass | source-verified |
| Observable — position, terms, next deadline, collateral/margin status | **Partial (FUT-06, FUT-09)** | source-verified |
| Observable — next enabling tool on every alert/notice/row | **Partial (FUT-09)** | source-verified |
| Recoverable — specific, non-destructive rejection codes | Pass | source-verified |
| Durable — observation derives from persisted state, not caller labels | Pass | source-verified |

## Complete trace

| Element | Current source reality |
|---|---|
| Public tool / action / exact schema | `get_futures_positions` (`markets`, `*`, read-only, generated closed read schema; returns `positions[]` and `enablingTool: 'close_position'`); `get_futures_curve` (`markets`, `*`, read-only, handler keys `cropId`/`crop`/`deliveryDays`, last omitted from closed schema — FUT-08); `get_upcoming_obligations` (finance, read-only) publishes a horizon-sorted deadline wall. |
| Registration / availability | Single entries in `quotes.ts#quotesToolEntries` and `finance.ts#financeToolEntries`; read-only `*` tools admitted in all phases by `availableToolsForState`; no placeholders. |
| Handler | `getFuturesPositions.invoke` maps live `market.positions` through `futuresMarkPriceCents` and `futuresMaintenanceFloorCents` (lines 681–718); `getFuturesCurve.invoke` derives quotes from `futuresQuoteCents` (lines 156–207); `get_upcoming_obligations` adds `futures_expiry:<id>` with `close_position` (finance.ts, lines 286–289). |
| Engine mutation | None — all three are read-only. |
| Scheduler / Night caller | Not used by reads; the same authorities are written by `markFuturesToMarket` and `enforceFuturesMaintenance`, so observations and settlement cannot disagree. |
| Persisted state / invariants | Rows are projections of `market.positions`, ledger margin and the reputation graph; no independent observation counter. |
| Observation / alert | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` pushes `futures:expiry` with absolute `expiryYearIndex`/`expiryDay` and `close_position` (lines 684–692); `MARGIN_CALL` notice carries day, `enablingTool: deposit_futures_margin` (market-system.ts, lines 1385–1395); `noticeEnablingTool` prefers the notice's own field then a code map (`observe-alerts.ts`, lines 4567–4581). Persona slice `SalesMarketPositions.futures` (observe.ts, lines 2234–2250) is built in `observe-views.ts` lines 1368–1424 with `maintenanceFloorCents`, `equityCents`, `marginCallAmountCents`, `marginCallRisk`, `marginCallDeadlineDay`, `marginCallYearIndex` but `enablingTool: 'buy_futures'` and prunable under `SALES_SLICE_CHAR_BUDGET = 900`. |
| Ledger / NAV | `initialMarginAtMarkCents` uses `FUTURES_INITIAL_MARGIN_RATE`; the displayed maintenance floor calls the same state-derived helper as enforcement; NAV margin bucket is ledger-derived. |
| Exact symbols | `quotes.ts#getFuturesPositions:671`, `#getFuturesCurve:146`; `observe-alerts.ts#namedDeadlines:684`, `#noticeEnablingTool:4567`; `observe-views.ts:1368–1424`; `observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER:51`, `#SALES_SLICE_CHAR_BUDGET:48`; `finance.ts:286`. |

## Resolved since prior audit

- FUT-01 resolved: the displayed floor calls `futuresMaintenanceFloorCents` and therefore includes the standing uplift (`quotes.ts`, line 706).
- FUT-02 resolved: expiry deadline uses absolute year/day in `namedDeadlines` (`observe-alerts.ts`, lines 684–692).

## Open findings

- FUT-06 (Medium): no `futures_margin_cure` row in `namedDeadlines` or `get_upcoming_obligations`.
- FUT-08 (Low): `deliveryDays` unreachable through the closed `get_futures_curve` schema.
- FUT-09 (Low): emitted observation fields exceed the published interface, `enablingTool` says `buy_futures` for an already-open/called position, and the slice is pruned before most others.

See [findings-and-fixes.md](findings-and-fixes.md).
