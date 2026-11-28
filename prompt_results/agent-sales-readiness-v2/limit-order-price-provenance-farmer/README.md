# Limit-order-price-provenance farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Partially ready.** Both named dead-surface seams are substantially fixed: resting limit orders really fill at the Night close and post cash, and live base prices carry catalog provenance. Remaining gaps: fill price bypasses the grade-adjusted authority, provenance is stored but never surfaced, stop orders do not exist, and the published lens is a spot-price proxy.

**Lens:** Two documented price surfaces — limit/stop fills and catalog provenance for base prices — may both be dead. **Persona:** seed-1 agent placing limit/stop orders and checking base-price attribution.

## Method and evidence labels
- Design grounding: `lat.md/catalog-domains.md`, `lat.md/validity.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md#Input market quote derivation`, plus `README.md`.
- Evidence: **source-verified**, **runtime-probed** (Node 26 TS loader, seed 1), **committed-artifact**. No bun/dispatcher season, no model provider, no edits outside this folder.

## Document index
| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | PARTIAL: limit orders observable; no stop surface. |
| 2. Order placement | [stage-2-order-placement.md](stage-2-order-placement.md) | WORKS with a current-day default-expiry nit. |
| 3. Fill engine | [stage-3-fill-engine.md](stage-3-fill-engine.md) | WORKS and posts cash; fill price bypasses grade authority. |
| 4. Base prices | [stage-4-base-prices.md](stage-4-base-prices.md) | PARTIAL: live prices catalog-sourced; literals are fallback. |
| 5. Provenance registers | [stage-5-provenance-registers.md](stage-5-provenance-registers.md) | GAP: registers don't back base prices; provenance not surfaced. |
| 6. Caller-price rejection | [stage-6-caller-price-rejection.md](stage-6-caller-price-rejection.md) | WORKS: execution price engine-derived. |
| 7. Settlement | [stage-7-settlement.md](stage-7-settlement.md) | WORKS: fills post real cash via `sellSpotLot`. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Lens is a spot-price proxy; no order placed. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 5 open + 1 works note |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence, boundaries |

## Cross-cutting facts
- `place_limit_order` (`tools/registry/markets.ts:302-356`) records a resting `kind:'limit_order'` scheduled item with `amountCents` as crossing threshold; `settleLimitOrdersNight` (`engine/market-system.ts:1252-1404`) fills it against the engine close via `sellSpotLot` and is wired at `:329`. (**source-verified**)
- `createMarketState(basePrices, provenance)` (`engine/markets.ts:376-416`) builds `priceProvenance` from supplied catalog provenance, falling back to `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:358-366`). `scenario.ts:446-464,557` supplies catalog provenance on live runs. (**source-verified**)
- `marketPriceProvenance` (`markets.ts:422-430`) has no caller in `src/` — provenance is stored but never surfaced by observation. (**source-verified**)
- Committed artifact: lens row seed 3 `deltaCents:16949, pass:true`, no proxy flag. (**committed-artifact**)

## Now-fixed since the prior sweep
- **Named "notice-only limit order with no fill engine" seam RESOLVED:** `settleLimitOrdersNight` is live and wired; `place_limit_order` returns `status:'resting'` as a deliberate pre-fill state, not a dead end. (**source-verified**)
- **Named "base prices hard-coded/untagged" seam substantially RESOLVED:** live runs source base prices from the crop catalog with `provenance.economics` and expose a fallback provenance object. Residual gaps are stages 4/5. (**source-verified**)
- Prior "no position/parked-order view in Observation" is resolved: `engine/observe-views.ts:764-...` publishes a `parkedOrders` slice. (**source-verified**)
