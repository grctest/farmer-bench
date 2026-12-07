# Stage 6 - Forecast-driven sale

Can the agent act on its forecast and realize a different sale price?

**Verdict: Partially functional (agent-timing only; no engine binding).**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Forecast effect on physics | none; description says so | `src/farmbench/tools/registry/info-economy.ts:1150-1151` |
| Sale price authority | engine market quote | `src/farmbench/engine/markets.ts:763-814` |
| Sale timing | agent chooses sale day/phase | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-275` |
| Forecast -> sale binding | none found | (no caller of submissions in sale tools) |
| Marketing plan target | stored but only coherence-scored | `src/farmbench/engine/marketing-plan.ts:181-328` |

## Trace

A price forecast is stored and later scored; it is never consumed by a sale
handler. The agent can still act on its own forecast by choosing *when* to sell,
and the market path moves day to day, so a well-timed sale realizes a different
price. But the engine does not bind, reward or gate the sale on the forecast.

## What works

- Forecast intervals are real information the agent can use to time a sale.
- Calibration gives feedback on accuracy.

## What is missing

- No mechanic turns forecast accuracy into a settlement difference: no fee
  waiver, no contract priority, no bonus, no penalty. The economic loop is
  entirely the agent's own decision quality (PF-3).

## Fix

If forecast-driven selling is meant to be a scored mechanic, add a bounded
sale-price adjustment (analogous to `adviceSalePriceMultiplier`) or a
forecast-accuracy bonus/malus at settlement, gated on a verified submission for
the sold crop/day.

## Evidence class

source-verified (absence of binding confirmed by rg over sale tools).
