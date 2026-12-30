# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/water-operations.ts#controlledDrainageRetention` | yes | yes | yes | 10 |
| `src/farmbench/engine/water-operations.ts#setDrainageOutlet` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-operations.ts#setDrainageBlocked` | yes | yes | yes | 3 |
| `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | yes | yes | yes | 24 |
| `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` | yes | yes | yes | 4 |
| `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain` | yes | yes | yes | 4 |
| `src/farmbench/engine/tile-drainage.ts#tileReopensField` | yes | yes | yes | 3 |
| `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` | yes | yes | yes | 3 |
| `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` | yes | yes | yes | 4 |
| `src/farmbench/engine/soil.ts#coverFractionForField` | yes | yes | yes | 7 |
| `src/farmbench/engine/soil.ts#isTrafficable` | yes | yes | yes | 13 |
| `src/farmbench/engine/soil.ts#soilTrafficabilityReason` | yes | yes | yes | 20 |
| `src/farmbench/engine/work-windows.ts#assessWorkWindow` | yes | yes | yes | 15 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 |

## Source files cited

- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/agronomy-field-weather.ts` — present
- `src/farmbench/engine/automation.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/tile-drainage.ts` — present
- `src/farmbench/engine/water-operations.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/engine/yield.ts` — present
- `src/farmbench/tools/harvest-gates.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/infrastructure.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/water-operations.ts` — present
- `src/farmbench/tools/registry/work-windows.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry-work-order-planting.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md#Drainage` | yes |
| `lat.md/land-water.md#Water operations` | yes |
| `lat.md/weather.md#Per-field weather and soil settlement` | yes |
| `lat.md/weather.md#Tile drainage, soil water, and pollination` | yes |
| `lat.md/weather.md#Work windows` | yes |
| `lat.md/crops.md#Soil` | yes |
| `lat.md/crops.md#Soil state, stress, and field settlement` | yes |

## Fixed-seed probes

| Probe | Seed | Command | Output | Key result |
|---|---|---|---|---|
| `probes/probe-orientation.seed1.ts` | 1 | `bun ...` | `probes/probe-orientation.seed1.out` | outlet mode, blocked flag, coefficient (7.8) and trafficability exposed; `manage_water_ops status` omits blocked flag |
| `probes/probe-retention.seed1.ts` | 1 | `bun ...` | `probes/probe-retention.seed1.out` | retention 0.35→0.60, bound [0.35, 0.6]; zeroed at ≥ field capacity; coefficient frozen at 7.8 |
| `probes/probe-physics.seed1.ts` | 1 | `bun ...` | `probes/probe-physics.seed1.out` | controlled drains more (190→186.375 vs 188.325); wetness override zeroes retention |
| `probes/probe-reopening.seed1.ts` | 1 | `bun ...` | `probes/probe-reopening.seed1.out` | `trafficable: true` but `workWindow`/`plant_field` refuse; blocked fails to reopen |
| `probes/probe-profit.seed2.ts` | 2 | `bun ...` | `probes/probe-profit.seed2.out` | 57.4 mm storm; `closedDays: 0` all modes; controlled peak 159.55 vs 177.45; NAV −35% / −75% |
| `probes/probe-weather-scan.seed1.seed2.ts` | 1,2 | `bun ...` | `probes/probe-weather-scan.seed1.seed2.out` | seed 1 dry (201.7 mm, max 11 mm); seed 2 wet (745.6 mm, max 57.4 mm) |

## Summary

- Anchors checked: 14
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes executed: 6 scripts, 6 output files
- Source, catalog, config, test or `lat.md` files modified: 0

## Remediation verification (2026-12-30)

Targeted commands run after implementing the findings (full suites and golden
regeneration intentionally skipped):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/controlled-drainage-remediation.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/engine/controlled-drainage-retention.test.ts tests/unit/engine/water-operations.test.ts tests/unit/engine/enh-slice-06.test.ts` | 24 pass, 0 fail |
| `bun test tests/unit/reachable-thresholds.test.ts tests/unit/water-fixes-setback-tile.test.ts tests/unit/final-assets-infrastructure.test.ts` | 24 pass, 0 fail |
| `bun test tests/unit/helper-readout-wiring.test.ts tests/unit/p2-environmental-observability.test.ts tests/unit/r47c-agent3-drainage.test.ts` | 15 pass, 2 fail (pre-existing unrelated: wildlife economic threshold; `cropStand.qualityHistory` fixture) |
| `bunx biome check --write` on the 15 touched source files + new test | clean formatting; warnings are pre-existing shadowed variables |

Runtime checks executed with fixed seeds:

- Seed 1 pure helpers: retention floor 0.35 (day 1) → cap 0.60 (day 26+);
  `effectiveDrainageCoefficientMmPerDay` at day 60 controlled = 4.8 vs 7.8 at
  age 0; a controlled outlet drains 1.65 mm vs 3.0 mm free above capacity and
  0 mm below capacity.
- Seed 2 dispatcher: `manage_water_ops status` reports a blocked-only field with
  `outletBlocked: true`, `blockedSinceDay`, and `effectiveDrainageMmPerDay`;
  `computeNav` field tile value is unchanged by outlet control (3,800,000 cents
  for free, controlled, and blocked).
- Seed 2 wet spell (days 76–90): the reachable pre-drain plant-available water
  fraction reaches 0.885 on day 83 (156.3 mm stored + 29.9 mm rain on loam),
  above the 0.85 onset; the regression test proves a free tile relieves the
  stress while controlled retention leaves a quality cost.

Remaining blockers: none.
