# Stage 04 - Weather and climate (canola)

**Stage question:** Is GDD Celsius on the 5/30/1,100 spring basis with no vernalization, does flowering heat apply, and does hive density / pollinator weather actually change seed set?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (whole-field yes; zone advance omits quality) | source-verified |
| Effective | Pass (heat, pollination, water stress change quality) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | N/A (weather stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| GDD Celsius basis 5/30/1,100 | `src/farmbench/catalog/data/crops/canola.json:4-10` | source-verified | present |
| Fahrenheit input scales x1.8 | `src/farmbench/core/units.ts` temperature converters + `src/farmbench/engine/phenology.ts#gddForDay` | source-verified | canonical |
| Stage authority `stageForStandGdd` / `solarGddModifier` | `src/farmbench/engine/phenology.ts#stageForStandGdd`, `#solarGddModifier` | source-verified | present |
| Flowering heat rule (30 C, 3-5%/day, `flowering`) | `src/farmbench/engine/timing-curves.ts:675-681` | source-verified | present |
| Heat rule consumed | `src/farmbench/engine/crop-zones.ts:1493-1494`; `src/farmbench/engine/agronomy.ts` flowering heat factor | source-verified | live |
| Water-stress Ky (overall 0.95, flowering 1.2) | `src/farmbench/engine/yield.ts:202` | source-verified | present |
| Ky stage mapping matches catalog `flowering` peak | `src/farmbench/engine/yield.ts:259-267`; `canola.json:70` | source-verified | consistent |
| Hive density 0.5 hives/ac, fs25 sensitivity 0.5 | `src/farmbench/engine/bees.ts:605-609`, `:628` | source-verified | present |
| `pollinationFactor` applies coverage and forage weather | `src/farmbench/engine/bees.ts:690-722` | source-verified | present |
| Computed at flowering and fed to the stand | `src/farmbench/engine/agronomy.ts:1345-1356`, `:2047` | source-verified | live caller |
| Bloom-spray bee hazard | `src/farmbench/engine/crop-completion-harvest.ts` (`beeHazardYieldFactor`) | source-verified | live |

## End-to-end trace

`runTick` -> agronomy -> `quarterlyCropGdd` -> `advanceCropStandTick` -> at flowering `canonicalPollinationFactor` (`agronomy-field-weather.ts:8-28`) -> `settleStandDay` -> `cumulativeQuality` -> harvest `harvestPollination` -> lot value.

## Source-verified specifics

- `pollinationFactor` is a real yield input: range 0.925..1.075 for `fs25_boosted`, averaged into quality history consumed at harvest.
- `waterStressStageFor('canola','flowering')` returns the flowering Ky 1.2, matching the catalog `water_sensitivity_peak: flowering`.
- The 30 C upper GDD ceiling means canola stops accumulating GDD above 30 C, while the 30 C flowering-heat rule independently penalises pod set.

## Gaps

- The zoned advance call supplies no `quality` (`src/farmbench/engine/agronomy.ts:2103-2110` -> `crop-zones.ts:671-690` defaults every quality input to 1), so a zoned canola stand accumulates GDD without daily stress in that call. (Part of CAN-01.)
