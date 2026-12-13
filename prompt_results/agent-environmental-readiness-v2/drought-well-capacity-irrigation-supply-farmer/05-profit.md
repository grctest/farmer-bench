# Stage 5 - Profit

Stage question: does a fixed-seed drought year show a real yield and cash penalty versus a non-drought counterfactual?

## What works

- Drought has real physical channels: the climate system applies a drought regime's drier/hotter weather (`src/farmbench/engine/weather.ts:1355-1390`), the `drought` event is active state (`src/farmbench/engine/events.ts:473-481`), and agronomy prices ET-deficit water stress through the stage-specific Ky path (`src/farmbench/engine/yield.ts#etDeficitYieldFactor`, documented in `lat.md/crops.md:35`).
- Water supply has real settlement consequences: capacity-clamped passes apply less water and post less energy (`src/farmbench/engine/water-rights.ts:1747-1877`), annual allocation is consumed by delivered volume (`1878-1901`), and over-allocation is an inspectable violation (`1784-1795`).
- Drought outlet grades and docks are state-derived (`droughtLotGradeCeiling`, `droughtOutletLotBlock`, `src/farmbench/engine/water-rights.ts:355-450`), and NAV carries water-right capital (`src/farmbench/engine/scoring.ts:413-423`, `850`).

## What is broken or missing for an AI agent

- **No counterfactual lens exists for water supply.** The environmental lens list has soil/water-stress and stock-water lenses but no well-capacity or drought-vs-normal water lens (`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-1522` (counterfactual specs; no water-supply lens)), and the reference baseline publishes no such row. The profit stage therefore cannot be evaluated with committed evidence (WELL-04).
- **The reference year is unprofitable, so there is no profitable baseline for this persona.** The published scripted year loses money on seeds 1-3 (`README.md:3`), so "a drought-aware irrigator turns a profit" has no committed support (WELL-09).
- **Water-right NAV is far below purchase cost.** A right costs `2,500/ML + 100/LPM + 1,000/acre` (`src/farmbench/tools/registry/water.ts:360-370`) but is marked at a flat 1,000 cents/acre (`src/farmbench/engine/scoring.ts:369`, `413-423`). A 40-acre domestic-well purchase costs about 117,500 cents and is marked at 40,000 - an immediate 77,500-cent NAV loss that can make a rational drought hedge look like value destruction (WELL-05).
- **Regime drought does not create any water-supply penalty**, so in most dry years the "drought year" arm of a comparison would differ only through weather, not through well capacity (WELL-02).

## Verdict

Drought is physically real and water use settles honestly, but the supply-side economic claim is unmeasured, unsupported by a committed baseline, and partly muted by the missing regime severity and the NAV mark.
