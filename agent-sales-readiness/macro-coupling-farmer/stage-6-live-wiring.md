# Stage 6 — Live wiring

This stage asks whether the input-market quote path is genuinely called during the season, not merely an exported helper. Verdict: **works.** `placeInputOrder` is invoked by the registered `order_input` tool, the macro helpers are reached inside it, the evening market system is in the canonical tick, and scheduled deliveries are received into inventory by a live system. No section-4 macro helper is dead code.

## What works

- `inputsToolEntries` (`src/farmbench/tools/registry/inputs.ts:26`) is imported at `src/farmbench/tools/registry.ts:47` and spread into the dispatcher at `:170`; its `order_input` entry (order 51, phase `M/A/E`, `inputs.ts:30-35`) invokes `placeInputOrder` at `inputs.ts:219-244`. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- `placeInputOrder` (`src/farmbench/engine/input-market.ts:479-852`) is the live caller of all three macro helpers: `commodityReferenceMovePct` (`:620-623`), `macroAdjustedUnitPriceCents` (`:624-628`), and `MACRO_COUPLING_BETAS` indirectly through `:90`. None of these is test-only.
- The market reference is produced by a live system: `createMarketSystem` is assembled at `src/farmbench/engine/systems.ts:176`, and that system calls `stepMarketPrices` (`src/farmbench/engine/market-system.ts:129-135`) and `deliverDueInputOrders` (`market-system.ts:18,540`). The latter gates on `phase === 'morning'` (`input-market.ts:874`) and books inventory receipts (`input-market.ts:873-958`). [[lat.md/simulation#Tick ordering]]
- Result codes are honest: `INSUFFICIENT_FUNDS` (`:687-696`), `STOCK_OUT` (`:548-557,594-604`), `PARTIAL_FILL` (`:826`) and COD remapping (`inputs.ts:245-254`) all derive from engine state. The ETA-revision notice for rationed orders is emitted at `inputs.ts:257-282`.

## What is broken or missing for an AI agent

- The live path is **mutating only**. Because no read-only caller of the quote helper exists (Stage 1 / F-02), an agent that wants to "read the beta-adjusted input quotes" as the persona describes must place an order first; the quote is not available as a pre-trade tool result.
- The energy leg, though reached through a live function, is effectively unwired at the argument level (F-01): the call chain is live, the energy *value* is always zero.
- Corroborating evidence from a sibling audit (`agent-readiness-v3/resilient-power-automation-farmer/stage-2-power.md:18`) notes that some diesel can be bought outside `order_input` through the yard `refuel` path priced by `fuelDeliveryCostCents` (`src/farmbench/engine/machinery.ts:573-580`); those litres bypass the coupling. Direct source verification of that line was blocked by the environment EIO fault, so this is recorded as a caveat rather than a numbered finding.

## How to fix

1. Add the read-only quote tool from Stage 1 so the already-live helper has a non-mutating caller; keep `placeInputOrder` as the single settlement authority.
2. Pass a seeded `energyMovePct` at `input-market.ts:624-628` (Stage 2 fix).
3. If yard refuelling is in scope for this persona, route it through the same quote helper so bulk diesel spend carries the beta; add a dispatcher test asserting `order_input` with `product: 'diesel'` reaches `MACRO_COUPLING_BETAS` and posts `cash`.

## Evidence

`registry.ts:47,170`; `inputs.ts:26,30-35,219-244,245-282`; `input-market.ts:479-852` (esp. `:620-628,687-696,826,873-958`); `market-system.ts:18,129-135,540`; `systems.ts:176`. Runtime seeded probe unavailable (environment EIO), see folder README.
