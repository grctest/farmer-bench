# Stage 2 — Acquisition

## Intent

The agent must order seed, fertilizer, lime and crop protection; compare prices and suppliers; respect bulk rules and shocks; and wait for delivery before planting. Design references: `lat.md/machinery-labor#Inputs and upkeep`, `lat.md/events-markets#Supply shocks and competitors`, `lat.md/tools#Observations`, and `lat.md/catalog-domains#Products, markets, and finance`.

## Surface assessment

| Tool/path | Exposed | Reachable | Functional | Notes |
|---|---:|---:|---:|---|
| `get_input_market` | Yes | Yes | Yes | Returns catalog product quotes, supplier, unit, stock cap, bulk tiers, ETAs and active shocks. |
| `order_input` | Yes | Yes | Yes | Pays cash, schedules `input_delivery`, returns ETA and fulfilled quantity. |
| `cancel_input_order` | Yes | Yes | Yes | Refunds prepaid amount less the seed restocking fee. |
| Morning delivery | Yes | Yes | Yes | `deliverDueInputOrders` mints inventory and clears prepaid expense. |
| `pendingInputs` | Yes | Yes | Yes | Prevents a careful agent from planting before delivery. |
| Supplier bulk discounts | Yes | Yes | Yes | Applied only when fulfilled quantity reaches the tier. |
| Per-order supplier strike/price shock | Yes | Yes | Yes | Seeded per supplier/day in `placeInputOrder`. |
| Catalog-wide supply-shock lifecycle | Partial | Realism only | No in standard | `catalogSystemOptions` wires `supplyShocks` only for `realism_v1`. |

## What works

**Runtime-probed, seed 1.** `get_input_market` returned per-product catalog quotes rather than the old zeroed calculator. The full standard crop probe ordered `seed-corn_early`, `fertilizer-n` and `herbicide-broadleaf`; all arrived on the next morning and were present in inventory. `order_input` accepted total seed units in the catalog rate unit and returned due day/year and ETA. A water right was also purchased through `buy_water_right` and recorded on the field.

**Source-verified.** `placeInputOrder` validates positive integer quantity, supplier category, refuge bounds, cash, stock caps, shock rationing and bulk tiers (`src/farmbench/engine/input-market.ts:487`). It posts cash → prepaid expenses at `:796`; `deliverDueInputOrders` posts prepaid expenses → inventory at `:934`. Seed cancellation uses the same deposit/restocking economics (`src/farmbench/engine/input-market.ts:320`). `pendingInputs` is published by `buildObservation` (`src/farmbench/engine/observe.ts:1265`).

## Broken or incomplete

### V5-12 — standard runs never advance catalog-wide supply shocks

`catalogSystemOptions` deliberately omits `supplyShocks` unless `rulesetId === 'realism_v1'` (`src/farmbench/engine/systems.ts:81`). `createStandardSystems` also constructs `createMarketSystem(options.grainHandling)` without the market-system options object (`src/farmbench/engine/systems.ts:193`), so the `advanceSupplyShocks` branch at `src/farmbench/engine/market-system.ts:135` is not reached in standard. The full standard probe ended with `activeShocks:0`.

Per-order supplier strikes and price shocks still work because `placeInputOrder` draws them directly (`src/farmbench/engine/input-market.ts:588`, `:661`). The gap is the catalog-wide shock lifecycle promised by `lat.md/events-markets#Supply shocks and competitors`.

**Fix.** Pass `options.supplyShocks` into `createMarketSystem` for both rulesets, or explicitly document and rename the standard behavior as “supplier-order shocks only.” Add a standard-run test that advances a seeded catalog shock and observes rationing/price effects.

### Seed inventory is encouraged but not enforced

`requireSeedInventoryForPlantOrder` and `consumeSeedInventoryForPlantOrder` exist (`src/farmbench/engine/input-market.ts:1221`, `:1274`) but have no production caller outside observation. `createPlantingWorkOrder` falls back to a provisional cash charge when no matching seed lot exists (`src/farmbench/tools/registry-work-order-planting.ts:459`). The runtime warm-day probe planted with **zero seed lots**, charged 358,800¢ provisionally and activated the order.

**Impact.** A careful agent can obey `pendingInputs`, but the engine does not prevent an incorrect agent from planting before delivery. Provisional planting also bypasses seed-lot germination/variety identity.

**Fix.** Make real seed inventory mandatory for crop planting. Reuse `requireSeedInventoryForPlantOrder` before activation and `consumeSeedInventoryForPlantOrder` exactly once at successful binding. If a legacy provisional path is retained, put it behind an explicit scenario flag, not the default public tool.

## Verdict

**Acquisition is functional and materially improved since v4.** The remaining standard gap is the inactive catalog-wide supply-shock lifecycle; the remaining integrity gap is optional seed inventory.
