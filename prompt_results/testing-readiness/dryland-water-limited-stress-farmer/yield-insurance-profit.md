# Water stress to yield, insurance, and profit reachability

Docs: `lat.md/crops.md#Yield and harvest`, `#Soil`; `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`; `lat.md/information-programs.md#Insurance`; `lat.md/validity-evidence.md#Baselines`.

Source: `src/farmbench/engine/soil.ts#waterStress`, `yield.ts#etDeficitYieldFactor`/`WATER_STRESS_KY`/`waterStressFactor`, `agronomy.ts#etWaterQualityFactor`, `insurance-engine.ts#preventedPlantingCentsForCrop`, `water-rights.ts`.

## Two water-stress authorities - both live, one advisory alias

- `soil.ts#waterStress(soil)` (`soil.ts:673-680`) is `1 - availableWaterFraction`, clamped 0..1.
- `agronomy.ts` consumes it as `legacyWaterQuality: 1 - waterStress(soil)` (`agronomy.ts:1949`) and `etWaterQualityFactor` returns `min(legacyWaterQuality, ET-deficit factor)` (`agronomy.ts:182-197`). So the soil-moisture stress is **not** merely a read: it is a live cap on the water-quality channel that enters the daily quality product.
- `yield.ts#etDeficitYieldFactor(cropId, ETa, ETm, stage)` (`yield.ts:312-328`) applies `max(0, 1 - Ky * (1 - ETa/ETm))` with stage-specific `WATER_STRESS_KY` (`:199`).
- `yield.ts#waterStress` is only an alias of the advisory `waterStressFactor` (`yield.ts:96-101, 184`), which is documented as a legacy calculator with no production caller (`lat.md/crops.md#Yield and harvest`).

Answer to the prompt's "does `waterStress`/`etDeficitYieldFactor` actually reduce yield": yes for the ET-deficit factor and for the soil-moisture cap; only the `yield.ts#waterStress` alias is advisory. The two same-named functions are a readability trap (D8-5).

## Insurance

`preventedPlantingCentsForCrop` exists in `insurance-engine.ts` (`lat.md/information-programs.md#Insurance`). `claim_prevented_planting` requires a real policy, an active qualifying event and a filed acreage report, coverage must be in force before the loss day (`cropPolicyCoversDay`), and one indemnity per policy/event/year is enforced by `preventedPlantingClaimKey`. Caller amount/date/evidence overrides are ignored. In this dryland scenario, prevented planting is the honest fallback when the water or planting window closes.

## Profit reachability - arithmetic, not a claim

Using the published constants (40-acre opening field, `LITRES_PER_ACRE_MM = 4,046.856`):

| capacity | delivery over 40 ac |
|---|---|
| 25 ML annual right | ~154 mm/year |
| implied default well (~47.6 LPM, `defaultWellCapacityLpm`) | ~0.42 mm/day |
| domestic well (138 LPM reliable) | ~1.23 mm/day |
| river right (315 LPM reliable) | ~2.80 mm/day |

A 10 mm pass over 40 acres is 1.62 ML. At the implied default well it takes ~24 days; at the river-well flow ~3.6 days. Since stage-weighted demand peaks at 1.5 around flowering, the default well cannot time a pass to a stage window - it is effectively a trickle. The 282,000c one-year river right is what makes irrigation an actual lever, and the 25-80 ML annual limits bound the season.

Whether rain plus irrigation makes the year survivable was **not settled**: no season was executed in this re-run (full scored runs are out of scope). The committed reference baseline reports all three fixed scripted seeds unprofitable (-23.0M / -27.5M / -16.6M cents), which is context about the scripted driver, not a dryland verdict (`lat.md/validity-evidence.md#Baselines`).

## Verdict

Yield coupling: **guarded** (two live paths, one advisory alias). Insurance: **guarded** (source-verified). Profitability: **not probed**.
