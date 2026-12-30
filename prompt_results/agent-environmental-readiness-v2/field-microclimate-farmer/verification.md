# Verification ledger

Runtime and source verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
Probes ran with Bun 1.5.0, fixed seed `1`, through `src/farmbench/engine/facade.ts` +
`src/farmbench/runner/dispatcher.ts` (no live model provider). Probe scripts live in `/tmp/mc-probes/`
(not committed) and are named below so the results can be reproduced.

## Evidence classes

- `source-verified` — symbol/path checked in the current tree.
- `runtime-probed` — probe executed and output captured below.
- `blocked` — attempted but not completed inside the audit budget (recorded, not a pass).

## Source symbol anchors (all resolve)

| Anchor | File | Symbol | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/weather.ts#fieldWeather` | yes | yes | yes | 23 |
| `src/farmbench/engine/weather.ts#fieldLocationFromId` | yes | yes | yes | 22 |
| `src/farmbench/engine/weather.ts#hailDamageForField` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#hailSwathIntensity` | yes | yes | yes | 5 |
| `src/farmbench/engine/weather.ts#frostPocketOffsetForProfile` | yes | yes | yes | 6 |
| `src/farmbench/engine/weather.ts#fieldWeatherProfileForField` | yes | yes | yes | 20 |
| `src/farmbench/engine/weather.ts#weatherForField` | yes | yes | yes | 19 |
| `src/farmbench/engine/weather.ts#forecastWeather` | yes | yes | yes | 10 |
| `src/farmbench/engine/weather.ts#microclimateForIdentity` | yes | yes | yes | 4 |
| `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` | yes | yes | yes | 4 |
| `src/farmbench/engine/spatial/weather-field.ts#cellDelta` | yes | yes | yes | 4 |
| `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` | yes | yes | yes | 4 |
| `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` | yes | yes | yes | 12 |
| `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | yes | 6 |
| `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` | yes | yes | yes | 12 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | yes | yes | yes | 3 |
| `src/farmbench/engine/soil.ts#coverFractionForField` | yes | yes | yes | 7 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 96 |
| `src/farmbench/tools/harvest-gates.ts#harvestFrostOutcome` | yes | yes | yes | 4 |
| `src/farmbench/tools/harvest-gates.ts#harvestFrostRefusal` | yes | yes | yes | 3 |

Zero-caller anchors: `src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor` is
exported and tested but has **no production caller** (only `validity/authority-map.ts` + tests);
it is the advisory profile-aware cell helper noted in `lat.md/weather.md`.

## Source files cited

`engine/weather.ts`, `engine/agronomy.ts`, `engine/agronomy-field-weather.ts`,
`engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/crop-zone-commit.ts`,
`engine/harvest-moisture.ts`, `engine/spatial/weather-field.ts`, `engine/spatial/grid-tick.ts`,
`engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/drying.ts`,
`engine/water-operations.ts`, `engine/scenario.ts`, `engine/protected-cultivation.ts`,
`tools/harvest-gates.ts`, `tools/registry-work-order-harvest.ts`, `tools/registry/quotes.ts`,
`tools/registry/observability.ts`, `tools/registry/observe.ts`, `tools/registry/land-auctions.ts`,
`tools/registry/perennial-blocks.ts`, `tools/input-schema-fallbacks.ts`,
`runner/lifecycle-drivers-environmental.ts`, `runner/scenario-library.ts` — all present.

## lat.md references (all resolve)

`lat.md/weather.md`, `lat.md/spatial-realism.md`, `lat.md/crops.md`, `lat.md/tool-domains.md`,
`lat.md/tool-catalog.md`, `lat.md/environmental-systems.md`.

## Runtime probes

| Probe | Command | Result |
|---|---|---|
| Orientation surface | `bun /tmp/mc-probes/probe-orientation.ts` | `get_field_microclimate` OK; `get_climate` OK but `regime: null`; `get_field_status` rows have **no** `microclimate`/`locationM`/`weatherOutlook`; `get_field_harvest_outlook` OK; `get_spatial_exposure` OK |
| Opening identity | `bun /tmp/mc-probes/probe-identity.ts` | `home_place_40:F-001` → `benchmark-loam` (0,0,0,1); `home_place_40:F-002` → low frost pocket; etc. |
| Set/clamp profile | `bun /tmp/mc-probes/probe-surface.ts` | `set_field_microclimate` OK with no ledger cost; clamp result `drydown 10`, `hail 3`, `pocket -3`; local tMin `-0.7 → -3.8 °C`, precip `0.7 → 0.8 mm`; outlook moisture `34.1 → 34.5` |
| Observation surface | `bun /tmp/mc-probes/probe-observation.ts` | `get_observation` field has `microclimate` with `explicit: true` and a field-resolved `weatherOutlook` band |
| Frost gate vs field pocket | `bun /tmp/mc-probes/probe-frost-gate2.ts` | seed 1 day 226: regional tMin `4.9`, field local tMin `1.6` (pocket −3/elev −12); `harvestFrostOutcome` still `gated: false` (regional read) |
| FROST_RISK payload | `bun /tmp/mc-probes/probe-frost-refusal.ts` | corn/soybean refusal has **no** `enablingTool`; only `sugar_beet` carries `notice.enablingTool: 'harvest_field'` |
| Drydown trajectory | `bun /tmp/mc-probes/probe-drydown-hail.ts` | `estimateFieldHarvestMoisturePct` rate 0 → 35.0, 0.38 → 34.2, 0.65 → 33.7, 0.72 → 33.6, 1.2 → 32.6 |
| Hail multiplier | `bun /tmp/mc-probes/probe-drydown-hail.ts` | regional 0.9 × swath 0.8 × multiplier 0.75/1/1.2/1.45 → 0.540/0.720/0.864/1.000 |
| Counterfactual lens | `bun /tmp/mc-probes/probe-lens.ts` | `runLensCounterfactual('field-microclimate-farmer','1')` → `navDeltaCents: 0`, `cashDeltaCents: 0`, `pass: false` |
| Unit tests | `bun test tests/unit/microclimate-tails.test.ts` | 10 pass / 0 fail (catalog seeding, temperature bounds, hail/drydown profile differences, frost settlement, standard cell weather) |
| Unrelated test | `bun test tests/unit/engine/enh-zoned-harvest-settlement.test.ts` | 11 pass / 1 fail: "a wet zone harvest is docked more than a dry one" (`wetLot.storageQuality?.storability` undefined) — pre-existing, out of scope |
| Full-year scripted season | `bun src/farmbench/cli.ts run --seed 1 --driver scripted_farm_year --years 1` | `blocked`: timed out at 300 s; programmatic `runScriptedFarmYears('1',1,'dispatcher',…)` ran 600 s and only printed the prelude line before timing out |
| Full-year noop loop | `bun src/farmbench/cli.ts run --seed 1 --driver noop_loop --years 1` | `blocked`: exceeded 120 s in this container |

## Summary

- Source anchors checked: 21; missing: 0; unexported: 0.
- lat.md references unresolved: 0.
- Runtime probes executed: 11 (9 pass, 1 pre-existing unrelated test failure, 2 blocked full-year runs).
- No files under `src/`, `tests/`, catalogs, config, `lat.md/`, `prior/` or `probes/` were modified.


## Implementation verification (2026-12-30)

Targeted checks run after the fixes (no full suites, no golden regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/microclimate-tails.test.ts` | 13 pass / 0 fail |
| `bun test tests/unit/entity-readiness/contractors-harvest-gates.test.ts tests/unit/engine/enh-slice-25.test.ts tests/unit/engine/enh-slice-25b.test.ts` | 25 pass / 0 fail |
| `bun test tests/unit/tool-schema-parity.test.ts` | 7 pass / 0 fail |
| `bun test tests/unit/tools/read-tool-arg-parity.test.ts` | 2 pass / 0 fail |
| `bunx biome check tests/unit/microclimate-tails.test.ts` | no errors |
| `bun /tmp/probe-verify.ts` (seed 1, day 226) | opening `F-001` `{-11 m, -2.6 °C, 0.38 %/day, 0.75x}`; neutral gate `gated:false`, pocket `{-12 m,-3 °C}` gate `gated:true` (local `1.9 °C` vs regional `4.9 °C`); `FROST_RISK` has `enablingTool: harvest_field` / `overrideArg: frostOverride`; `get_field_status` has `microclimate`+`localWeather`+`regionalWeather`; `get_field_microclimate` has `explicit:true`, `windDirectionDeg`, `relativeHumidityPct`, `isWetDay`, `regionalTMinC/TMaxC`, `cellWeather`; fallow `get_field_harvest_outlook` → `predictedMoisturePct: null`; `get_climate` → resolved `regime.kind: neutral`; field forecast `tMinC 0.9` vs regional `3.0` |
| `bun /tmp/probe-set.ts` | `set_field_microclimate` cost `15000`, ledger posting +1, cash `-15000`, clamps `frostPocket -3`, `hail 0.25`, `drydown 0.01`; same-day re-call cost `0` |
| `bun /tmp/probe-lens4.ts` | `runLensCounterfactual('field-microclimate-farmer','1')` → `deltaCents: 55447`, `pass: true`, `proxy: true`, distinct arm hashes |
| `bun /tmp/probe-auction.ts` | sale auction win creates `F-002` with `microclimate { -11 m, -2.6 °C, 0.38 %/day, 0.75x }` |

### Intentionally changed reference values

- Opening-field hashes changed because `microclimateForIdentity` now draws only non-neutral `MICROCLIMATE_CATALOG` slots (F-01).
- The `field-microclimate-farmer` lens delta/hash changed because it now sets real sheltered/exposed `FieldWeatherProfile` state and prices it through `hailDamageForField` as a declared proxy (F-07).
- `get_field_harvest_outlook`'s zero-rate fallback now uses the crop catalog `field_drydown_rate_pct_per_day` midpoint instead of 0.6 (F-12).
- Committed golden/reference artifacts were deliberately not regenerated per the operator speed rule.
