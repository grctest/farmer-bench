# Stage 1 — Orientation

**Current state: works.**

`get_coop_equity`, `get_reputation`, `get_shared_market`, `manage_markets calendar|bid`, `get_profit_levers` and forecast/report notices are public reads. Observation now has `coop`, `reputation` and `marketReport` views (`src/farmbench/engine/observe.ts`), and `get_profit_levers` advertises co-op/contract/hedge/negotiation/report levers (`src/farmbench/engine/profit-opportunities.ts:241-280`).

**Now fixed:** CH-10 — a competitor catalog is shipped and loaded (`src/farmbench/catalog/data/competitors/competitors.json`, `src/farmbench/catalog/loader.ts:316,362`) and the dispatcher seeds the arena (`src/farmbench/runner/dispatcher.ts:401-404`), so `get_shared_market` (`src/farmbench/tools/registry/foundation.ts:774-776`) is no longer structurally empty. CH-17 — coop/hedge levers now get baseline relevance 5 (`profit-opportunities.ts:623`), so they can appear on a fresh farm. Source-verified, runtime not re-probed.
