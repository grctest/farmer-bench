# Stage 07 — Observation and alerts

**Verdict: Partial (position disclosed; two disclosure defects).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `get_futures_positions` discloses position, terms, next payment/deadline | `tools/registry/quotes.ts#getFuturesPositions` at `589-637` | Returns every stored position with mark, P&L, initial margin, expiry, enabling tool `close_position` | S |
| Maintenance floor disclosure | `quotes.ts:622-624` | Uses raw 6% rate, not `futuresMaintenanceFloorCents` → FUT-01 | S |
| `buildObservation` discloses deadlines | `tools/registry/finance.ts#namedDeadlines` at `215-218`, consumed by `engine/observe.ts#buildObservation` | `futures_expiry:<id>` with `close_position` hint — only for same-year expiry → FUT-02 | S |
| Notice enabling tool | `engine/observe-alerts.ts:2247` (`INFRASTRUCTURE_FAILED` mapping); `MARGIN_LIQUIDATION` notice has no enabling tool | Margin notice names the liquidation event but not a next enabling tool; position already closed | S |

## Complete trace

- **Tool / schema**: `get_futures_positions` is `phase:'*'`, `readOnly:true`, provider-visible; no required args.
- **Availability / registration**: one `markets` entry at order 75; always callable.
- **Handler / engine read**: `quotes.ts:599-635` reads `state.market.positions` and the live mark via `engine/markets.ts#futuresMarkPriceCents`.
- **Engine mutation**: none (read-only).
- **Scheduler / Night caller**: no caller; `buildObservation` rebuilt per provider round (CA `tools.md#Observations`).
- **Persisted state / invariants**: reads only; no mutation.
- **Observation / alert**: `get_upcoming_obligations` payable wall (`finance.ts:190-250`), `buildObservation` deadlines, `MARGIN_LIQUIDATION` notice.
- **Ledger / NAV**: read-only `margin` bucket in NAV (`scoring.ts:623`).
- **Fix FUT-01**: replace `quotes.ts:622-624` with the authority `futuresMaintenanceFloorCents(state, position, markCents)`.
- **Fix FUT-02**: use absolute-day comparison in `finance.ts:215-218`.
- **Evidence class**: S; no runtime probe.
