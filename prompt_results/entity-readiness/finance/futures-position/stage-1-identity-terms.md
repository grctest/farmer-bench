# Stage 1 - Identity and terms

Instrument: `futures position` (`FuturesPosition` in `src/farmbench/engine/markets.ts`). Marked to market with margin.

## Evidence matrix

| Field | Value | Source | Evidence |
|---|---|---|---|
| Initial margin | `FUTURES_INITIAL_MARGIN_RATE = 0.08` | `engine/markets.ts:126` | source-verified |
| Maintenance margin | `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06` | `engine/markets.ts:133` | source-verified |
| Daily carry | `FUTURES_CARRY_BPS_PER_DAY = 0.6` | `engine/markets.ts:136` | source-verified |
| Convergence horizon | `FUTURES_CONVERGENCE_DAYS = 120` | `engine/markets.ts:139` | source-verified |
| Prompt aliases | `_MAINTENANCE_MARGIN_RATE`, `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS` | `engine/markets.ts:147-149` | source-verified |
| Terms readout | initial margin, maintenance floor, mark, unrealized P&L, expiry | `tools/registry/quotes.ts:653-701` | source-verified |

## Trace

`buy_futures` derives the entry price from the engine term structure (`futuresQuoteCents`, `engine/markets.ts:616`) and the margin from the engine notional, not from a caller rate. `get_futures_positions` recomputes `maintenanceFloorCents` through `futuresMaintenanceFloorCents(state, position, markCents)` (`quotes.ts:686-688`), which includes the standing uplift (`market-system.ts:1110-1119`). The underscore names are compatibility aliases that forward to the single authorities, not a second value source.

## Caveat

`get_futures_positions` also publishes `initialMarginCents` recomputed from the *current* mark (`quotes.ts:683-685`), not the margin actually posted (`position.marginCents`, which is spread in the row). It is a hypothetical figure beside a real one and can mislead. Recorded as a Low finding.

## Stage verdict

**Fully functional** for identity/terms. Constants and readout are state-derived; no caller-supplied rate or deadline is accepted.
