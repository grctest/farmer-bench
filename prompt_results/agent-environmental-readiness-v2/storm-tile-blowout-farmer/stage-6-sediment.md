# Stage 6 — Sediment

**Question:** are erosion losses settled with real consequences (`waterwaySedimentLossKgHa`)?

## What works

- `waterwaySedimentLossKgHa` (`src/farmbench/engine/tile-drainage.ts:488+`) is **now called** in the live agronomy tick for tiled fields: `src/farmbench/engine/agronomy.ts:770-780` passes runoff depth, slope, `waterwayFraction` and `waterwayCondition`, and adds the result to `erosionLossKgHa` (`:781-783`). This closes the prior audit's dead-code finding.
- `applyTileBlowout` degrades `waterwayCondition` to 70% (`tile-drainage.ts:454`), so a blowout raises subsequent sediment loss.
- The erosion rate is converted to a nightly soil/nutrient debit (`agronomy.ts:784-792`: `nightlySoilLossKgHa = erosionLossKgHa / 365`, `applyNightlyErosionLoss`).

## What is broken / missing for an agent

- The settled consequence is **economically negligible**. `lossFraction = min(0.002, nightlySoilLossKgHa / 100_000)` (`agronomy.ts:788`), so even a large sediment number is capped at 0.2% of the soil pool per night and typically orders of magnitude smaller. There is no water-quality credit/penalty and no way to spend on waterway upkeep (F-49-04).
- `waterwayConveyanceShare` and `waterwayAnnualMaintenanceCents` (`tile-drainage.ts:250,473+`) are uncalled, so the maintained-waterway benefit is not priced.
- Sediment is not exposed as a named observation field; the agent sees only `waterwayConditionPct` in `get_drainage_risk`.

## How to fix

Add `waterwaySedimentLossKgHa` to `FieldObservation` and a priced consequence: route the sediment debit into `soilMemoryYieldFactor` with a calibrated coefficient, wire `waterwayConveyanceShare` into the erosion calculation, and add a paid `maintain_waterway` action sourced from `waterwayAnnualMaintenanceCents`.

**Docs:** `lat.md/crops.md#Soil`, `lat.md/land-water.md#Drainage`, `lat.md/tools#Observations`.
