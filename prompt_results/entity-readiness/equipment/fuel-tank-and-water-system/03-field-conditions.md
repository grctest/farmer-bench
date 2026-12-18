# Stage 3 — Best and worst conditions (full cool tank + thawed water vs reserve + elevator + freeze + flood)

**Stage verdict: Fully functional** (the published freeze/premium/reserve mechanics are live; observation disclosure of stock-water freeze is the Low drift FS-WATER-OBSERVABILITY).

## Public tool / action and schema

- `refuel` with `source:'pump'` applies the +20¢/L elevator premium (`src/farmbench/tools/registry/machinery-logistics.ts#refuel` line ~918–920); with `source:'yard'` it draws inventory then schedules a shortfall delivery.
- `get_observation` publishes `fuel` (level by machine, reserve, usable litres, quote, fee, elevator premium, tiers, yard litres) and weather outlook with p10/p50/p90 bands (`src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#publishedForecastBand`).
- `manage_water_ops action:'trough'|'heater'` discloses freeze outcome via `checkStockWater` result (`frozenFraction`, `clear`, `heated`) and `STOCK_WATER_FROZEN` notices.

## Handler → engine mutation → persisted state

- Best case is state-derived: `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (lines ~1424–1455) reads catalog base (120¢/L fallback), active fuel supply shocks and corn macro coupling; `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL` and `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` apply the 15¢/L fee and bulk tiers; `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery` stamps the quote-derived cost into a dated scheduled item.
- Worst-case reserve: `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` clamps burn to `fuelTankL - FUEL_TANK_RESERVE_L` and sets `dry`/`lowReserve`; `lowFuelReserveObservation` publishes `alertCode: 'FUEL_RESERVE_LOW'`; `src/farmbench/engine/machinery-system.ts` emits a `FUEL_RESERVE_LOW` notice once per machine (lines ~2326–2335).
- Worst-case freeze: `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` maps `tMinC` to a frozen share (1 at ≤ −15 °C, 0.75 at ≤ −5 °C, otherwise a bounded ramp) and returns 0 when heated; `waterSystemStatus` multiplies supply by `(1 − freezeFraction)` and `pumpServiceFactor`.
- Worst-case flood: `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` and `#applyFloodAssetExposure` write down `structure.condition` and recompute resale through `machinery.ts#applyStructureConditionWrite` (FS-01 notes the capacity does not follow condition).

## Scheduler / Night caller

`src/farmbench/engine/events.ts` (~1189–1222) calls `#applyStructureWeatherDamage` for storm/structure-damage events and `#applyFloodAssetExposure` at night for an open flood incident; `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` applies freeze nightly.

## Observation / alert / ledger / NAV

Reserve/quote/tier/fee published in `buildObservation.fuel`; freeze event observable via `checkStockWater` result and notice codes; storm/flood write-down flows into `scoring.ts` structures bucket. No ledger posts on freeze itself except the priced ice-breaking round (`water-operations.ts#checkStockWater`).

## Exact source symbol

`src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`/`#fuelBurnAgainstReserve` · `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` · `src/farmbench/engine/water-operations.ts#waterSystemStatus` · `src/farmbench/engine/observe.ts#buildObservation`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Tank level, reserve, price published before running dry | source-verified | `observe.ts#buildObservation` fuel block | Pass |
| Freeze forecast published before stock freezes | source-verified | weather outlook + `checkStockWater` result; no water-specific observation field | Partial — FS-WATER-OBSERVABILITY (Low) |
| Elevator premium and bulk tiers are live | source-verified | `machinery-logistics.ts#refuel` line ~920; `#scheduleFuelDelivery` | Pass |
| Flood/storm damage writes condition and NAV | source-verified | `events.ts` → `infrastructure-assets.ts` | Pass |

Back to the [pack index](README.md).
