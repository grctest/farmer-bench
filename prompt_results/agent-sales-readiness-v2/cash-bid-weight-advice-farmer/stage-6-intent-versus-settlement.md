# Stage 6 — Intent versus settlement

A parked order must either be honestly labelled as intent-only or have a live executor that settles at the engine quote.

## What works

- `place_limit_order` (`src/farmbench/tools/registry/markets.ts:233-271`) parks a `limit_order` scheduled item with `productId`, `quantity`, `inventoryLotId`, a `priceCents` threshold and `dueDay`.
- `[src/farmbench/engine/market-system.ts#settleLimitOrdersNight]` (`market-system.ts:915-1019`) is **live** (called at `:254` in the Night path): it compares the engine `marketPrice` to the threshold, fills crossing orders via `sellSpotLot` at `quoteCents` (never the caller price), posts `LIMIT_ORDER_FILLED`, records `recordSaleReputation`, and expires/removes unfilled orders with `LIMIT_ORDER_EXPIRED`. `tests/unit/engine/p0-markets-core-integrity.test.ts:285-335` asserts cash increases on fill and is unchanged on expiry. `[[lat.md/validity#Exploits, metamorphic, and counterfactual]]`

## What is broken or missing for an AI agent

- The tool description still says "No intraday price path is modeled, so fills are NOT simulated: this tool records intent only and never moves cash or inventory" (`registry/markets.ts:237-238`) and its result reports `status:'resting', fillSimulated:false, cashEffectCents:0` (`:262-271`). A signal-reading agent is told the generic executable bridge is a no-op.
- The `limit_order_fill` baseline scenario parks an order with no inventory lot (`runner/scripted.ts:1029-1037`), so the committed artifact still shows `NOT_SIMULATED`/0 cash (`scripted-year-baseline.json:75-93`) despite the live executor.
- `sell_spot` has a separate crop path that settles immediately (`markets-tool-sell-spot.ts:476-501`); the two execution routes are not unified for signal-driven use.

## How to fix

- Update the `place_limit_order` description/result to describe Night fills at the engine quote, document required `productId`/`lotId`/`quantity`, and change the baseline scenario to include a saleable lot; add a `sell_signal` bridge (Stage 4) or document the limit order as the signal execution path.

## Evidence

- `registry/markets.ts:233-271`; `market-system.ts:915-1019,254`; `tests/unit/engine/p0-markets-core-integrity.test.ts:285-335`; `runner/scripted.ts:1029-1037`; `docs/reference/scripted-year-baseline.json:75-93`.
- Probe unrun (EIO); executor verified by caller chain and committed unit test.
