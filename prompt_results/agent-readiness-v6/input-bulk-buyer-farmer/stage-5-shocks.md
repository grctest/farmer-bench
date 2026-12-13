# Stage 5 - Shocks

Trace price shocks, strikes, rationing, revised ETAs, and inventory bridging without duplicate deliveries or caller-forged availability.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Enabled | `src/farmbench/engine/systems.ts#catalogSystemOptions` creates the shock system for every run (`systems.ts:88-112`). |
| Shock economics | `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`, `#rationedSupplyQuantity`, `#activeRationingShock` feed both quote and order (`input-market.ts:726-760`; `market-input-quote.ts:114-180`). |
| Supplier shocks/strikes | `SUPPLIER_PRICE_SHOCK_PROBABILITY` 0.2 / `SUPPLIER_STRIKE_PROBABILITY` 0.15, drawn per supplier-day on the `markets` stream (`input-market.ts:86-92`, `:714-720`, `:787-800`); the quote previews the same draws (`market-input-quote.ts:100-140`). |
| Revised ETA | A rationed fill appends `INPUT_ETA_REVISED` with the shock id (`src/farmbench/tools/registry/inputs.ts:430-470`); the Morning delivery pass catches up late rows with a notice (`input-market.ts:1100-1120`). |
| Inventory bridging | Delivered lots are held in inventory; the persona rides a shock on stock (`INPUT_STOCK_CAPS` per order). Under active shocks the bounded carry charge applies (`src/farmbench/engine/finance-system.ts:64-113`). |
| No duplicate deliveries | A strike/stock-out returns before scheduling; delivery asserts a unique lot id (`input-market.ts:714-760`, `:1064-1076`). |
| No caller-forged availability | Caller stock is ignored; availability comes from engine stock, standing and rationing (`:676-690`). |

## Trace

- Active shock -> category rationing/price multiplier -> quote and order agree.
- Exposed supplier strike draw -> `STOCK_OUT` with `strike: true`, no cash move; retry on another supplier or day.
- Short fill -> revised ETA notice and reduced scheduled quantity at the reduced prepaid cost.
