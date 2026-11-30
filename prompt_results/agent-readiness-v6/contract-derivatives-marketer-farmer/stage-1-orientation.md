# Stage 1 — Orientation

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `observe.ts#get_market_prices:856`; `market-rhythm.ts#manage_markets`; `market-channels.ts#get_market_standing:311`; `advanced-systems.ts#get_options:170`; `profit-levers.ts#get_profit_levers` | one entry each | source-verified |
| Reachable | `registry.ts#availableToolsForState` | phase `*` reads | source-verified |
| Executed | `dispatcher.ts:1291` → handlers | read-only | source-verified |
| Effective | offers/pricing variants/report days/cash bids/positions | state-derived | source-verified |
| Observable | `buildObservation` | visible | source-verified |
| Settled | read-only | n/a | source-verified |
| Repeatable | read-only | n/a | source-verified |

## Complete trace

Read tools expose offers, cash bids, buyer standing, contracts/positions and margin state without caller prices becoming truth. Finding: **V35-03 (Low)** — owner citations for three read tools are stale (see stage documents and findings).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
