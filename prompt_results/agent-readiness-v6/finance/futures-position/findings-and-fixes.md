# Findings and fixes — futures position

Severity: Critical = core-loop blocker/state corruption/mint/harness crash; High = advertised capability dead/materially misleading/exploitable; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.

Verdict: **Partially functional** (technical partial; economics not evidenced). Re-derived 2026-11-28.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| FUT-01 | Medium | source-verified | open | Readout maintenance floor ignores standing uplift |
| FUT-02 | Medium | source-verified | **NOW-FIXED** | Cross-year futures expiry now in the deadline wall |
| FUT-03 | Low (informational) | source-verified | open | Prompt-cited underscore constants are aliases |

## Finding detail

### FUT-01 — Readout maintenance floor ignores standing uplift
`tools/registry/quotes.ts:645` publishes `maintenanceFloorCents = round(notional * FUTURES_MAINTENANCE_MARGIN_RATE)`. Night enforcement at `engine/market-system.ts:968-977` uses `futuresMaintenanceFloorCents` with `standingFactor = 1+(50-score)/500`; at score 0 the real floor is 1.1x the published rate, so the agent can believe equity is safe when Night liquidates. **source-verified.**
- Exact fix: import `futuresMaintenanceFloorCents` into `quotes.ts` and replace `:645` with that call; keep the base-rate line labelled as a baseline and add `standingScore`.
- Positive regression: score 0 shows floor `round(notional*0.06*1.1)` and Night liquidates at the same threshold.
- Negative regression: at score 50 readout equals Night floor; a caller-supplied score is ignored.

### FUT-02 — NOW-FIXED: next-year futures expiry omitted from deadline wall
The prior finding cited `finance.ts:216` adding `futures_expiry` only when `expiryYearIndex === yearIndex`. Current source has no such filter: `engine/observe-alerts.ts#namedDeadlines` pushes every open futures position with `position.expiryYearIndex`/`expiryDay`, computing `daysUntil` via absolute year-day ordinals (`daysUntilYearDay:399-405`) and attaching `enablingTool:'close_position'`. **source-verified. Remove as resolved.**
- Exact fix: none required.
- Positive regression: a day-350 position expiring day-10 next year appears by day 360 with the enabling tool.
- Negative regression: an expiry beyond the horizon stays hidden; same-year expiry appears once.

### FUT-03 — Underscore constants are aliases (informational)
`markets.ts:109-111` aliases forward to canonical constants at `:88-101`; `market-system.ts` consumes the canonical alias. No divergent second table exists. **source-verified.**
- Exact fix: none; if consolidating, update the consumer name first.
- Positive regression: all six exports resolve to published values.
- Negative regression: no module defines a second maintenance/carry/convergence literal.

## Now-fixed / resolved items (verified against current source)
**FUT-02** is resolved: deadline wall moved to `observe-alerts.ts#namedDeadlines` with absolute ordinals and no same-year filter. FUT-01 and FUT-03 reproduce.

## Verified present (no finding)
Margin/constants single-sourcing, `futuresSettlementEntries` paying `max(0, margin+P&L)` with losses past margin to `accounts_payable`, market-truth marks, unique ids, covenant/lien gates, balanced ledger and NAV survival — all **source-verified**.
