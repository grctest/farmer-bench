# Findings and fixes — futures position

Severity: **Critical** (core-loop blocker / state corruption / mint / harness crash), **High** (advertised capability dead, materially misleading, exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Three findings re-derived on 2026-11-28; none resolved by recent commits.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| FUT-01 | Medium | source-verified | open | Readout maintenance floor ignores standing uplift |
| FUT-02 | Medium | source-verified | open | Next-year expiry omitted from deadline wall |
| FUT-03 | Low (informational) | source-verified | open | Prompt-cited underscore constants are aliases, not stale symbols |

## Finding detail
### FUT-01 — Readout maintenance floor ignores standing uplift

**Severity: Medium. Status: open. Class: source-verified.**

`quotes.ts:622-624` publishes `maintenanceFloorCents = round(notional * FUTURES_MAINTENANCE_MARGIN_RATE)`. Night enforcement at `market-system.ts:968-977` uses `futuresMaintenanceFloorCents` with `standingFactor = 1 + (50-score)/500`. At score 0 the real floor is 1.1x the published rate, so the agent can believe equity is safe when Night liquidates.

- **Exact fix**: import `futuresMaintenanceFloorCents` into `quotes.ts` and replace lines 622-624 with `futuresMaintenanceFloorCents(state, position, markCents)`; keep the base-rate line labelled as a baseline and add `standingScore`.
- **Positive regression**: score 0 position shows floor `round(notional*0.06*1.1)` and Night liquidates at that same threshold.
- **Negative regression**: at score 50 readout floor equals Night floor; a caller-supplied `score` is ignored.
### FUT-02 — Next-year futures expiry omitted from deadline wall

**Severity: Medium. Status: open. Class: source-verified.**

`finance.ts:216` adds `futures_expiry:<id>` only when `position.expiryYearIndex === state.clock.yearIndex`. `markets.ts` sets `expiryYearIndex = yearIndex+1` when delivery day has passed, so those positions have no deadline disclosure for the rest of the current year.

- **Exact fix**: compare absolute day ordinals via `core/calendar.ts#absoluteRunDay` against the current ordinal and `horizonDays`.
- **Positive regression**: on day 350 open a day-10 position; by day 360 `futures_expiry` appears with `enablingTool:'close_position'`.
- **Negative regression**: expiry beyond the horizon stays hidden; same-year expiry appears exactly once.
### FUT-03 — Underscore constants are aliases (informational)

**Severity: Low. Status: open (no fix required). Class: source-verified.**

`markets.ts:109-111` aliases forward to the canonical constants at `:88-101`; `market-system.ts:976` consumes `_MAINTENANCE_MARGIN_RATE`. No divergent second table exists.

- **Exact fix**: none; if consolidating, update `market-system.ts:976` to the canonical name first.
- **Positive regression**: all six exports resolve to published values.
- **Negative regression**: no module defines a second maintenance/carry/convergence literal.
