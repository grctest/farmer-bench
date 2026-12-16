# Stage 6 — Forecast-driven sale

**Question:** can the agent act on its forecast and realize a different sale
price?

## What the source shows

- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`) accepts
  an optional `signalRef`, but that resolves through
  `src/farmbench/engine/market-advice.ts#adviceSaleDecision` against *delivered
  advice signals*, not against `info.forecastSubmissions`.
- `forecastSubmissions` is read only by the info tools and observation
  (`src/farmbench/engine/info-state.ts`, `tools/registry/info-economy.ts`,
  `tools/registry/info-value.ts`); a grep across `src/farmbench` finds no engine
  sale or pricing path that reads it.
- `lat.md/marketing-channels.md` states plainly: "Plans are intent records, not
  settlement authority."

## Verdict

**Confirmed suspect (F1, Medium).** The forecast is scored but never changes an
executed sale price. The agent's only route from a forecast to a better sale is
its own reasoning plus `sell_spot` at the engine quote; the engine grants no
forecast-based price adjustment.

## Fix

If forecasts are meant to be a decision input, add a state-derived signalRef
from a delivered price forecast (like the advice signal) so `sell_spot` can
memo it; otherwise label forecasts explicitly in the tool result as
scoring-only and point at `get_advice`/`sell_spot` for the live path.

## Evidence

Source-verified: `tools/registry/markets-tool-sell-spot.ts`,
`engine/market-advice.ts#adviceSaleDecision`, `engine/info-state.ts`;
committed-artifact: `lat.md/marketing-channels.md` "Marketing plans".
