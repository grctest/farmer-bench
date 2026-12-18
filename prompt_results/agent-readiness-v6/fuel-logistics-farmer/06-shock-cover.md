# Stage 6 — Shock cover

**Stage verdict: Partially functional.** Fuel *price* shocks reach every refuel path and work-order burn through `dieselQuoteCentsPerL`. Quantity *rationing* does not reach any refuel path, even though `order_input` diesel and the public shock/input readouts describe it as applying to fuel. This is the persona's core supply edge and the most materially misleading gap.

## Trace

| Gate | Current implementation | Exact symbol | Class |
|---|---|---|---|
| Shock state | `createSupplyShockSystem` rolls, expires and advances shocks; records carry `category`, `priceMultiplier`, `rationingPct`, `affectedProductIds`, `substitutes` | `src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem`, `#expireSupplyShocks` | source-verified |
| Price multiplier | `supplyShockPriceMultiplier` stacks active multipliers, floored at 1; used by `dieselQuoteCentsPerL` for category `fuel` and product `diesel` | `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`; `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (~1432–1440) | source-verified |
| Rationing helper | `supplyShockRationingPct` takes tightest cap; `rationedSupplyQuantity` returns available/shortfall with 50% substitute recovery | `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct`, `#rationedSupplyQuantity` | source-verified |
| Live rationing callers | `src/farmbench/engine/input-market.ts#supplierOrderFill` (~728–740), `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` (~134–150), and the engine's own notice path (~450–456). **No caller in `machinery-logistics.ts`, `machinery.ts`, `machinery-system.ts`, or `scheduler/index.ts`** | grep of `src/farmbench` | source-verified |
| `order_input` diesel | Category from catalog (`diesel.category === 'fuel'`); rationing can return `STOCK_OUT` or `PARTIAL_FILL` with a real shortfall | `src/farmbench/catalog/data/products/fuel.json`; `src/farmbench/engine/input-market.ts#placeInputOrder` | source-verified |
| `refuel` paths | Quote via `dieselQuoteCentsPerL`; no rationing check; `orderYardFuel` and `scheduleFuelDelivery` order the full requested litres; pump refuel is uncapped by supply | `src/farmbench/tools/registry/machinery-logistics.ts` (~845–853, ~918–1024, ~1323–1381) | source-verified |
| Observation | `get_supply_shocks` publishes rationing/price context; description says both apply to "input orders, fuel burn and contractor rates". `get_input_market` publishes active shock rationing for diesel | `src/farmbench/tools/registry/advanced-systems.ts` (~355–373); `src/farmbench/tools/registry/markets.ts` (~2023–2079) | source-verified |
| Burn quote | `postWorkOrderCosts` re-derives the shocked quote at posting tick from `state.supplyShocks` | `src/farmbench/engine/scheduler/index.ts` (~2135–2141) | source-verified |
| Settlement | Shocked price flows into `fuelDeliveryCostCents` (purchase) and `deliveredFuelPriceCentsPerL`/`fuelConsumptionPosting` (burn) | `fuel-pricing.ts#fuelDeliveryCostCents`; `machinery.ts#deliveredFuelPriceCentsPerL` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| A `fuel` shock with `rationingPct < 100` can make `order_input` diesel `STOCK_OUT`/`PARTIAL_FILL` | source-verified (static) | `input-market.ts#supplierOrderFill` (~740–751) |
| The same shock leaves `refuel` (no `machineId`) able to order the full amount at the shocked price | source-verified (static) | `machinery-logistics.ts#orderYardFuel` — no call to `rationedSupplyQuantity` |
| Pump refuel also bypasses rationing entirely | source-verified | `machinery-logistics.ts` (~918–990) |
| `get_supply_shocks`/`get_input_market` advertise rationing on fuel | source-verified | registry descriptions quoted above |
| A shock cannot drive the quoted diesel below the catalog/fallback base (multiplier floored at 1) | source-verified | `supply-shocks.ts#supplyShockPriceMultiplier`, `machinery.ts#dieselQuoteCentsPerL` (~1441) |
| Generator fuel ignores shocks and catalog entirely | source-verified | `src/farmbench/tools/registry/infrastructure.ts#refuel_generator` (~788); `src/farmbench/engine/power-system.ts` (~375) |
| No runtime shock scenario was played | not re-probed | operator forbade dispatcher probe |

## Open findings touching this stage

- **FL-02 (High)** — refuel/yard-delivery/pump rationing bypass (the prompt's still-open F2, confirmed at current owners).
- **FL-07 (High)** — generator fuel at flat fallback price with no yard draw.
- **FL-08 (Low)** — observation/quote context drift.

## Verdict

Price channel: **fully functional**. Rationing/availability channel: **not functional** on the refuel surface. Advertisement parity: **fail**. No runtime claim.
