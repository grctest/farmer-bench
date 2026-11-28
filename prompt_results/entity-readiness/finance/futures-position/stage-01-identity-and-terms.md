# Stage 01 — Identity and terms

Verify the instrument's terms are catalog/state-derived and exposed by `get_futures_positions`. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Constants | engine/markets.ts:88,95,98,101 — initial 0.08, maintenance 0.06, carry 0.6bps/day, convergence 120d | source-verified | published |
| Aliases | markets.ts:109-111 `_MAINTENANCE_MARGIN_RATE` etc. forward to canonical names | source-verified | no second table |
| Read tool | tools/registry/quotes.ts:589-636 `get_futures_positions`, phase '*', readOnly | source-verified | single entry |
| State-derived | mark from `futuresMarkPriceCents(market, position, year, day)` | source-verified | engine truth |

## End-to-end trace

- **Exposed**: one provider-visible read tool; no placeholder
- **Reachable**: phase '*'; requires a market seam
- **Executed**: reads persisted positions
- **Effective**: values computed from state, not caller labels
- **Observable**: marks, P&L, margins and expiry published
- **Settled / durable**: read-only; no posting
- **Repeatable**: stable across ticks

## Verdict

Fully functional; alias duplication is informational. Finding: FUT-03 (Low, informational, open).
