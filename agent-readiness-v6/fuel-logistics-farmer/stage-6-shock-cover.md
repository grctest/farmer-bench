# Stage 6 — Shock cover (fuel-logistics farmer)

## Stage verdict

**Functional.** Fuel price multipliers and rationed supply reach quotes, orders, deliveries and observations; inventory bridges a shock and rejected/partial orders do not consume cash without fuel.

## Scope

Fuel price multipliers and rationed supply through quotes, orders, deliveries and observations; verify inventory bridges a shock and that rejected or partial orders do not consume cash without fuel.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `refuel`, `order_input`, `get_supply_shocks` M/A/E or `*` | source-verified |
| Provider schema / aliases | No shock override argument on `refuel`/`order_input` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `dieselQuoteCentsPerL` uses `activeSupplyShocks` + `supplyShockPriceMultiplier`; `input-market.ts#placeInputOrder` uses `rationedSupplyQuantity` | source-verified |
| Engine mutation | `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`, `#rationedSupplyQuantity`; `src/farmbench/engine/input-market.ts#supplierOrderFill` | source-verified |
| Scheduler / Night caller | `postWorkOrderCosts` applies `supplyShockPriceMultiplier('fuel','diesel')` | source-verified |
| Persisted state / invariants | `state.supplyShocks`, inventory diesel lots, scheduled deliveries; `assertStateInvariants` | source-verified |
| Observation | `get_supply_shocks` publishes shocks; `get_input_market` publishes the shocked quote | source-verified |
| Ledger / NAV / scoring | Only filled quantities are charged; partial/refused orders refund the unfilled amount; inventory lots carry prepaid value into `scoreFarmRun` | source-verified |

## Positive path

During a fuel shock the quote rises and delivered quantity is rationed; an agent with yard inventory can bridge the window, and a partial order charges only the filled litres.

## Negative / guard path

A rejected or zero-fill order posts no cash debit; a rationed delivery cannot create fuel from nothing. Shock inputs are state-derived, not caller-supplied.

## Citations

`src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`, `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`, `src/farmbench/tools/registry/market-input-quote.ts` (registry consumer), `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `src/farmbench/engine/input-market.ts#placeInputOrder`, `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`, `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

No stage-specific defect was found in current source.
