# Stage 5 — Shocks

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do price shocks, strikes, rationing, revised ETAs and inventory bridging work without duplicate deliveries or caller-forged availability?

## Trace

| Element | Value |
|---|---|
| Public tools | `order_input`, `refuel`, `get_input_market`, `get_supply_shocks` |
| System | `src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem` created by `src/farmbench/engine/systems.ts#catalogSystemOptions` (line 104) |
| Helpers | `#supplyShockPriceMultiplier` (stacked, floored at 1), `#rationedSupplyQuantity` (provisional 50% substitute recovery, reports available/shortfall), `#activeRationingShock` (tightest cap), `#expireSupplyShocks` |
| Order integration | `placeInputOrder` applies rationing then shock price then macro; a `STOCK_OUT` rejection posts nothing |
| Supplier draws | `SUPPLIER_PRICE_SHOCK_PROBABILITY` 0.2 / `SUPPLIER_STRIKE_PROBABILITY` 0.15 on the `markets` stream keyed by year/supplier; seed comes from `context.seed` (`inputs.ts:413`) |
| ETA | `inputDeliveryEtaTick` from due year/day; `deliverDueInputOrders` catches up late morning ticks and files `INPUT_DELIVERY_LATE` |
| Duplicate guard | scheduled item removed on delivery; existing lot id throws rather than double-delivering |
| Persisted state | `state.supplyShocks.records`, scheduled deliveries |
| Invariant | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Gap
`refuel` yard restock prices diesel through `dieselQuoteCentsPerL` (shock-aware) but does not apply supply-shock rationing or the strike draw that `order_input` applies; the two diesel purchase paths therefore see different availability. This is a cross-path inconsistency noted from source; the persona's "strike" stage is only fully exercised through `order_input`.
