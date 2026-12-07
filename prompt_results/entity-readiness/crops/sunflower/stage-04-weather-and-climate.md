# Stage 04 - Weather and climate (sunflower)

**Stage question:** Is GDD Celsius on the 6.7/38/1,200 basis with no vernalization, does flowering heat apply, and does hive density / pollinator weather actually change seed set?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (whole-field yes; zone advance is GDD-only) | source-verified |
| Effective | Pass (heat, pollination, water stress change quality) | source-verified |
| Observable & recoverable | Pass (status publishes stresses and pollination) | source-verified |
| Settled & durable | Pass (quality history persists) | source-verified |
| Repeatable & economical | N/A (weather stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| GDD Celsius basis 6.7/38/1,200 | `src/farmbench/catalog/data/crops/sunflower.json:4-10` | source-verified | present |
| Fahrenheit input scales x1.8 | `src/farmbench/core/units.ts` temperature converters + `src/farmbench/engine/phenology.ts#gddForDay` | source-verified | canonical converter |
| Stage authority `stageForStandGdd` / `solarGddModifier` | `src/farmbench/engine/phenology.ts#stageForStandGdd`, `#solarGddModifier` | source-verified | present |
| Flowering heat rule (36 C threshold, 2-4%/day, `flowering` stage) | `src/farmbench/engine/timing-curves.ts:656-662` | source-verified | present |
| Heat rule consumed in zoned/agronomy path | `src/farmbench/engine/crop-zones.ts:1487-1488`; `src/farmbench/engine/agronomy.ts` flowering heat factor | source-verified | live |
| Water-stress Ky (overall 0.85, flowering 1.15) | `src/farmbench/engine/yield.ts:203` | source-verified | present |
| Ky stage mapping for sunflower | `src/farmbench/engine/yield.ts:259-267` (only `flowering` maps) | source-verified | partial |
| Hive density 0.5 hives/ac and fs25 sensitivity 0.5 | `src/farmbench/engine/bees.ts:605-609`, `:629` | source-verified | present |
| `pollinationFactor` applies hive coverage and forage weather | `src/farmbench/engine/bees.ts:690-722` | source-verified | present |
| Computed at flowering and fed to the stand | `src/farmbench/engine/agronomy.ts:1345-1356`, `:2047` | source-verified | live caller |
| Accumulated into quality history | `src/farmbench/engine/phenology.ts:711-712`, `:871-892` | source-verified | live |
| Bee-adjacent bloom-spray hazard | `src/farmbench/engine/crop-completion-harvest.ts` (`beeHazardYieldFactor`) | source-verified | live at harvest |

## End-to-end trace

`runTick` -> agronomy per field -> `quarterlyCropGdd` (`agronomy.ts:1321`) -> `advanceStandDayWithClimate`/`advanceCropStandTick` -> at `stage === 'flowering'` `canonicalPollinationFactor` (`agronomy-field-weather.ts:8-28`) -> `settleStandDay` (`pollinationFactor` accumulator) -> `cumulativeQuality` -> harvest `harvestPollination` factor -> lot value.

## Source-verified specifics

- The 38 C upper ceiling means sunflower keeps accumulating GDD up to 38 C, so a hot spell does not zero GDD - it only feeds the 36 C flowering-heat loss rule.
- `pollinationFactor` is a real multiplicative yield input, not a notice: factor range is 1 +/- 0.15 x 0.5 = 0.925..1.075, and it is averaged into the quality history consumed at harvest.
- `pollinationSensitivityForEffect` is explicitly advisory-only and must not be a second multiplier (`bees.ts:612-624`); the live effect is `pollinationFactor`.

## Gaps

- Catalog `water_sensitivity_peak` is `seed fill` (`sunflower.json:70`), but `waterStressStageFor` maps only `flowering` for sunflower; `grain_fill` falls back to the lower `overall` Ky 0.85 rather than a seed-fill peak. (SUF-08.)
- The zoned advance path accumulates GDD through its own loop (`crop-zones.ts:143` GDD entry, `:1487-1488` heat rule) rather than `advanceCropStandTick`; stress detail differs from the whole-field path.
