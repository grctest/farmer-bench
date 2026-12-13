# Stage 4 - Energy

Stage question: does `irrigationEnergyCostCents` charge the higher pumping cost once per delivered litre?

## What works

- Energy is `(litres / 1,000,000) * (kWhPerMl / pumpEfficiency)`, priced at the right's tariff or the published default 12 cents/kWh (`src/farmbench/engine/water-rights.ts:793-828`), with efficiency clamped to 0.05..1 and invalid values rejected.
- Settlement charges it exactly once, on the *delivered* depth after the capacity clamp, and posts a single balanced utilities/cash entry (`src/farmbench/engine/water-rights.ts:1856-1877`, `2018-2034`). The event record carries `volumeMl`, `energyKwh` and `costCents` for later reads (`1883-1892`).
- The pump's condition/capacity affects deliverable mm through `wellCapacityMm`, and a failed well/pump asset blocks the order with `enablingTool: 'repair_infrastructure_asset'` (`src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-67`).
- `get_water_status` shows a planned-pass energy estimate and the settled cost per ML, including the efficiency divisor (`src/farmbench/tools/registry/water.ts:259-271`, `176-190`).

## What is broken or missing for an AI agent

- **Drought never raises pumping energy** (WELL-01). `irrigationEnergyKwh` and `waterSourceCostCents` depend only on volume, kWh/ML, efficiency and price - no drought, lift or water-table term. The catalog comment claims wells "keep pumping (at lower efficiency)" under drought (`src/farmbench/catalog/water.ts:58-61`), but the implementation only cuts availability; nothing lowers efficiency or raises kWh/ML as severity rises. At severity 1 the agent gets the same energy bill per delivered mm as in a wet year, so the "raises pumping energy" half of the lens is absent from both the estimate and the settlement.
- **Energy is charged on pumped mm, but the crop receives effective mm.** Stage weight, uniformity and setback reduce what the soil gets (`src/farmbench/engine/water-rights.ts:1802-1849`) while the bill uses `appliedMm` (`1858-1862`) - defensible physically, but the readout's projection shows neither the stage gain nor the uniformity loss, so an agent comparing fields sees identical costs for a clogged pivot and a clean one (WELL-08).
- **No drought term means no decision changes**: there is no economic reason to prefer waiting out a drought versus irrigating now on the energy side; the only drought cost is the capacity cut.

## Verdict

Energy is charged once, correctly balanced, on delivered litres - but it is not drought-sensitive, so the lens's energy half is uncalibrated and unobservable.
