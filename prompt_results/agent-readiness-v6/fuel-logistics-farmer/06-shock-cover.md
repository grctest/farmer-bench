# Stage 6 — Shock cover

Trace fuel price multipliers and rationed supply through quotes, orders,
deliveries, and observations; verify inventory bridges a shock and rejected or
partial orders do not consume cash without fuel.

## Evidence matrix

| Gate | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `get_supply_shocks` (`*`) reports active shock records, `priceMultiplier`, `rationingPct`, substitutes. `get_input_market` reports per-product `priceMultiplier`, `rationingPct`, `available`, `shockIds`. | `src/farmbench/tools/registry/advanced-systems.ts#supplyShocksTool`; `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` | source-verified |
| Reachable | Shock status is `*`; the `fuel` category shock is reachable in a 365-day run from `src/farmbench/catalog/data/events/` definitions. | `get_supply_shocks`; `src/farmbench/engine/supply-shocks.ts#rollSupplyShocks` | source-verified |
| Executed | Price side: `dieselQuoteCentsPerL` applies `supplyShockPriceMultiplier(active, 'fuel', 'diesel')` to the catalog base before macro coupling; this is shared by `refuel`, `postWorkOrderCosts`, and `order_input`. Rationing side: only `placeInputOrder` calls `supplyShockRationingPct` + `rationedSupplyQuantity` (fulfillable = floor(available); `PARTIAL_FILL`/`STOCK_OUT`). | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`; `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`, `#supplyShockRationingPct`, `#rationedSupplyQuantity`; `src/farmbench/engine/input-market.ts#placeInputOrder` | source-verified |
| Effective | **Gap F2:** `refuel` → `orderYardFuel` → `scheduleFuelDelivery` never calls `supplyShockRationingPct`/`rationedSupplyQuantity`. During a rationed fuel shock a caller can schedule an unlimited yard delivery at the shocked price while `order_input` is capped. | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `#orderYardFuel`, `#scheduleFuelDelivery`; grep shows zero `rationed` uses there | source-verified |
| Observable | Shock price is reflected in `observation.fuel.quoteCentsPerL` (built from `dieselQuoteCentsPerL`) and in `get_input_market`; shock records are only visible via `get_supply_shocks` (not embedded in `observation`). | `src/farmbench/engine/observe.ts`; `get_supply_shocks` | source-verified |
| Settled / durable | `postLedgerEntry` only posts for the fulfilled quantity in `placeInputOrder`; a refused order (`STOCK_OUT`/`VALIDATION_ERROR`) returns the original state, so cash is not spent without fuel/missed delivery. `revalidateSupplyShockExposure` retro-rations an already-scheduled `fuel_delivery` if a shock *starts* after it was scheduled (refunds the difference), so the F2 hole is opening-time only. | `src/farmbench/engine/supply-shocks.ts#revalidateSupplyShockExposure`; `placeInputOrder` | source-verified |
| Repeatable | Shock expiry (`expireSupplyShocks`) stops taxing quotes. | `src/farmbench/engine/supply-shocks.ts#expireSupplyShocks` | source-verified |

## Shock-cover failure on the `order_input` path (F-02)

`order_input` is the only purchase path that honours rationing. Its delivered
diesel lot has no `fuelGrade` (`deliverDueInputOrders`), and `refuel` refuses any
ungraded drawn lot with `VALIDATION_ERROR`. Therefore an agent that buys diesel
through the rationed path cannot burn it, and the only burnable route (`refuel`)
ignores rationing. Neither path provides complete shock cover today.

## Cash-without-fuel check

- `placeInputOrder` checks `state.finance.cashCents < costCents` **before**
  posting and posts only the fulfilled `costCents` (after rationing/stock cap).
- `scheduleFuelDelivery` checks cash before posting; a rejected/rolled-back call
  returns the original state (the `scheduled` append and ledger post are atomic
  in the returned object).
- A `fuel_delivery` later rationed by a newly-starting shock is refunded through
  `revalidateSupplyShockExposure` (cash debit / prepaid credit).

## Verdict for this stage

**Not functional as specified** (source-verified): the rationing half of shock
cover is disconnected on the burnable `refuel` path (F2), and the rationed
`order_input` path yields unburnable ungraded fuel (F-02). Price multipliers are
live on both paths.

### Post-remediation status (2026-12-31)

**Fully functional.** `refuel` now applies `supplyShockRationingPct` and
`rationedSupplyQuantity` (with substitute recovery) to the yard and pump paths
(F-01), and `order_input` diesel deliveries are stamped burnable (F-02), so
both purchase routes honour shock pricing and rationing.
