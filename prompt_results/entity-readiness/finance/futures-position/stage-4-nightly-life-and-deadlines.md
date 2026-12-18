# Stage 4 — Nightly life and deadlines

**Stage verdict: Partially functional.** The Night chain runs expiry, mark, maintenance enforcement and liquidation in order; the margin call has a live 3-night cure path and a year-aware deadline check. The cure-by day is not on the deadline wall (FUT-06).

Persona: seed `1`, standard ruleset/scenario, 365-day horizon. All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence class |
|---|---|---|
| Executed — scheduler/Night systems actually run | Pass | source-verified |
| Executed — `createMarketSystem` wired unconditionally into `createStandardSystems` | Pass | source-verified |
| Effective — accrual/mark/margin/liquidation mutate state | Pass | source-verified |
| Observable — expiry and notice paths publish state, deadline and enabling tool | **Partial (FUT-06)** | source-verified |
| Recoverable — non-destructive missed-deadline path with cured/uncured branches | Pass | source-verified |
| Durable — persisted fields survive tick and year boundary | Pass | source-verified |

## Complete trace

| Element | Current source reality |
|---|---|
| Public tool / action / exact schema | `deposit_futures_margin` (`markets`, `*`, `order: 64.5`, closed schema `position`/`positionId`/`amount`/`amountCents`); `get_upcoming_obligations` (finance, read-only) and `get_futures_positions` (markets, read-only) are the deadline readouts. |
| Registration / availability | All single registrations; `deposit_futures_margin` is phase `*` so it can be called in Night or between phases; no prerequisites. |
| Handler / Night caller | `createMarketSystem` Night block (`market-system.ts`, lines 549–558) calls, in order, `applyDeliveryWindowMisses`, `settleExpiredFutures`, `markFuturesToMarket`, `enforceFuturesMaintenance`, limit-order fills, option marks and option margin calls. `runTick` invokes the assembled system set and then `assertStateInvariants` (`tick.ts#runTick`, lines 102–119); `systems.ts#createStandardSystems` includes `createMarketSystem` unconditionally. |
| Engine mutation | `markFuturesToMarket` stamps `markCents`, `unrealizedCents`, `marginFloorCents`, `lastMarkYearIndex`, `lastMarkDay` (lines 1970–1984) — no cash posting. `enforceFuturesMaintenance` computes `equity = marginCents + round((mark-entry)×qty×direction)` and compares to `futuresMaintenanceFloorCents`: above floor → continue; below floor and no call → stamp `marginCallDeadlineDay = day + 3`, `marginCallYearIndex = yearIndex`, emit `MARGIN_CALL` notice with `enablingTool: deposit_futures_margin`; below floor and overdue → `futuresSettlementEntries` posting, remove position, emit `MARGIN_LIQUIDATION` (lines 1348–1435). |
| Cure path | `depositFuturesMargin` (`market-system.ts`, lines 1248–1338) validates position id, safe-integer positive amount and cash; debits `margin`/credits `cash`; recomputes equity + `floorAfter` and clears `marginCallDeadlineDay`/`marginCallYearIndex` only when `equityAfter >= floorAfter` — a token deposit cannot restart the liquidation clock. |
| Persisted state / invariants | `marginCallDeadlineDay`, `marginCallYearIndex`, mark fields persist on `MarketState.positions`; `assertStateInvariants` runs each tick; ledger balance enforced by `postLedgerEntry`. |
| Observation / alert | `MARGIN_CALL` notice message names the cure-by day and `FUTURES_MARGIN_ENABLING_TOOL = 'deposit_futures_margin'`; `namedDeadlines` lists `futures:expiry` with `close_position` (`observe-alerts.ts`, lines 684–692); `get_upcoming_obligations` adds `futures_expiry:<id>` (`finance.ts`, lines 286–289). No margin-cure deadline entry (FUT-06). |
| Ledger / NAV | Liquidation uses the same balanced settlement helper; the loss beyond margin is a payable, not negative cash; NAV sees `margin` at par and the payable through obligations. |
| Exact symbols | `market-system.ts#createMarketSystem:549–558`, `#enforceFuturesMaintenance:1341`, `#depositFuturesMargin:1248`, `#FUTURES_MARGIN_CURE_DAYS:1243`, `#FUTURES_MARGIN_ENABLING_TOOL:1244`, `#settleExpiredFutures:1993`, `#markFuturesToMarket:1963`; `observe-alerts.ts#namedDeadlines:684`; `tools/registry/finance.ts#get_upcoming_obligations:286`. |

## Resolved since prior audit — year-aware margin call and cross-year expiry

- Current `enforceFuturesMaintenance` reads the stored `marginCallYearIndex`: `overdue = marginCallDeadlineDay !== undefined && (clock.yearIndex !== marginCallYearIndex || clock.day >= marginCallDeadlineDay)` (lines 1364–1367). A call stamped near year end liquidates at the year boundary rather than being lost or firing immediately. The prior "deadline ignores the year" claim is **not** re-reported.
- `namedDeadlines` uses absolute `expiryYearIndex`/`expiryDay` for futures expiry (FUT-02 resolved); `settleExpiredFutures` filters with `expiryYearIndex < yearIndex || (=== && day >= expiryDay)` (lines 1998–2003).
- There is no premium-decay lifecycle for futures; the analogous carry is in `futuresQuoteCents` (line 725) and converges to spot at expiry, consistent with `events-markets.md`.

## Open finding

FUT-06 (Medium): the 3-night cure-by is published in the notice and the position record but is absent from `Observation.deadlines` / `get_upcoming_obligations`; the persona-gated `marketPositions` slice that does show it is pruned early under the 900-char budget. See [findings-and-fixes.md](findings-and-fixes.md).
