# Verification: dryland / water-limited stress

## Fixed setup

Seed 1, single shipped ruleset, 365-day attempt, a short annual water right and a
low-flow well under dry weather. No live run.

**Runtime: not re-probed.** No test suite, check chain, dispatcher probe, model
provider or `lat check` was run.

## Verified in source

| Claim | Evidence |
| --- | --- |
| Rights/wells written once, id reused | `engine/water-rights.ts:225-277` |
| Annual usage reset per crop year | `engine/water-rights.ts:121-139` |
| Well capacity single drought discount | `engine/water-rights.ts:286-301` |
| Feasibility gate order and codes | `engine/water-rights.ts:643-779` |
| Volume/energy/cost authorities | `engine/water-rights.ts:782-828` |
| Stage weights 1.5/1.4/1.3, 0.7/0.5 | `engine/water-rights.ts` (`:831-861`) |
| Settlement clamps and notices | `engine/water-rights.ts:1740-1901` |
| VRI validation and per-zone settlement | `engine/variable-irrigation.ts:98-165` |
| Tile drainage derates | `engine/tile-drainage.ts:161-220` |
| Infrastructure field block | `engine/infrastructure-assets.ts:1249-1259` |
| Power year-aware export keys | `engine/power-system.ts:413-417, 620-756` |
| Frost gate/outcome/eligibility | `engine/water-rights.ts:1260-1378` |
| Winterisation per crop year | `engine/water-rights.ts:951-1005` |
| Burst absolute-day window | `engine/water-rights.ts:1021-1146` |
| ET-deficit yield path | `engine/agronomy.ts:243-249`; `engine/yield.ts` |
| Prevented-planting pricing | `engine/insurance-engine.ts:423-433` |
| Water observation block | `engine/observe.ts:3336`; `engine/observe-alerts.ts` |

## Not verified

- No live dry-year playthrough, so no assertion about whether a given seed's
  water-limited season is winnable or about terminal NAV.
- No measured magnitudes for the stage-weight water creation or the re-purchase
  cap bypass; both are reasoned from code.
- No frost night was simulated, so the one-night-late guard is a code-path
  conclusion, not an observed outcome.
- Tile/power/generator behaviour was read, not exercised.

## Queries used

- `grep` over `lat.md` for `water right|well|drought|irrigation|frost|winteris|burst|tile|prevented planting|et deficit|water stress`.
- `grep` over `src/farmbench` for `acquireWaterRight|checkIrrigationFeasibility|irrigationEnergyCostCents|irrigationVolumeLitres|wellCapacityMm|irrigationStageWeight|frostPlantingGate|frostProtectionOutcome|winterisationStatus|burstPipeOutcome|pivotUniformityFactor|pumpedTodayLitres|armFrostProtection|advanceWaterOpsNight|sensorIrrigationAdvice|setVariableIrrigation|installTile|infrastructureBlocksField|preventedPlantingCentsForCrop|etDeficitYieldFactor|waterStress`.
- Targeted reads: `engine/water-rights.ts`, `tools/registry/water.ts`,
  `engine/water-operations.ts`, `engine/variable-irrigation.ts`,
  `engine/tile-drainage.ts`, `engine/infrastructure-assets.ts`,
  `engine/agronomy-field-weather.ts`, `engine/agronomy.ts` (frost/burst),
  `engine/power-system.ts`, `engine/insurance-engine.ts`,
  `tools/registry/field-work.ts` (`install_tile`).

## Evidence summary

The water economy is state-derived and mostly well-guarded: caller depths,
grades and prices are echoed rather than honoured, and the permit/well/soil gates
share one capacity authority. The defects are leaks in that authority: a
re-purchase that zeroes usage, a stage multiplier that delivers more water than
pumped, and a frost guard computed from a different weather source than the
frost kill it protects against.
