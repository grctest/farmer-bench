# Stage 1 — Identity and terms (futures)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Exposed | `buy_futures` (order 63), `close_position` (64), `deposit_futures_margin` (64.5) in `src/farmbench/tools/registry/markets.ts` | Pass |
| Published constants | `FUTURES_INITIAL_MARGIN_RATE = 0.08`, `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06`, `FUTURES_CARRY_BPS_PER_DAY = 0.6`, `FUTURES_CONVERGENCE_DAYS = 120` in `src/farmbench/engine/markets.ts` | Pass |
| Single authority | Underscore aliases `_MAINTENANCE_MARGIN_RATE`, `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS` forward to the published values | Pass |
| Caller price/rate rejected | Entry comes from `futuresQuoteCents`; exit from `futuresMarkPriceCents`; no caller price is read | Pass |
| Status readout | `get_futures_positions` publishes positions and marks | Pass |

Trace: `src/farmbench/tools/registry/markets.ts#buy_futures` → `src/farmbench/engine/markets.ts#futuresQuoteCents`. No finding.
