# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: co-op equity, reputation, shared market, market calendar/bid, options, negotiation status and levers are readable with real actions and current positions.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Co-op equity | `get_coop_equity` (community registry) over `coopEquityValueCents` (`src/farmbench/engine/coop.ts`) | source-verified |
| Reputation | `get_reputation` (`src/farmbench/tools/registry/community.ts:423`) | source-verified |
| Market read | `get_shared_market`; `manage_markets` actions `enable/calendar/bid/weight` (`src/farmbench/tools/registry/market-rhythm.ts:64,70,79,173`) | source-verified |
| Report days | `MARKET_REPORTS` (planting intentions day 90, crop progress 190, livestock-on-feed 210, supply/demand 250) | source-verified (doc + symbol) |
| Options | `get_options` (advanced systems) over catalog strikes/premiums | source-verified |
| Negotiation | `get_negotiation_status`; sessions redacted (no reservation price) via `publicNegotiationSessions` (`src/farmbench/tools/registry/advanced-systems-negotiation.ts`) | source-verified |
| Levers | `get_profit_levers` | source-verified |

Read-only stage.

No findings at this stage.
