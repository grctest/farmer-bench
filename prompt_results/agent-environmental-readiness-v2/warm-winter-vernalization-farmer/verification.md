# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, with
fixed-seed (`1`) dispatcher probes. No live model provider was called.

## Evidence classes

| Class | Meaning |
|---|---|
| `runtime-probed` | Executed against the current tree on seed 1 via the public dispatcher or named engine functions. |
| `source-verified` | Read directly in the current `src/` file named in the text. |
| `doc-verified` | Read directly in the current `lat.md/` file named in the text. |
| `not-probed` | Asserted from source only; no runtime run in this pass. |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/agronomy.ts#chillingHoursSincePlanting` | yes | yes | yes | 2 |
| `src/farmbench/engine/agronomy.ts#WINTER_WHEAT_CHILLING_HOURS` | yes | yes | yes | 9 |
| `src/farmbench/engine/phenology.ts#vernalizationProgress` | yes | yes | yes | 12 |
| `src/farmbench/engine/phenology.ts#vernalizationSatisfied` | yes | yes | yes | 6 |
| `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | yes | 7 |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | yes | 2 |

Additional anchors exercised by the probes:

| Anchor | Location |
|---|---|
| `chill-photoperiod.ts#CHILLING_SOIL_TEMP_C` | line 8 |
| `chill-photoperiod.ts#WARM_NIGHT_CHILL_SHARE` | line 11 |
| `chill-photoperiod.ts#nightChillHoursForSoilTemp` | line 20 |
| `phenology.ts#stageHoldForStand` | line 694 |
| `phenology.ts#effectiveGddForDay` | line 1198 |
| `crop-zones.ts#advanceZoneTick` / `#advanceAllZones` / `#isZoneMature` | lines 708 / 903 / 945 |
| `harvest-gates.ts#harvestWindowBlock` | line 59 |
| `harvest.ts#harvestGrade` | line 280 |
| `registry-work-orders.ts#terminationAllowedForStand` | line 232 |

## Source files cited

- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/phenology.ts` — present
- `src/farmbench/engine/chill-photoperiod.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/timing-curves.ts` — present
- `src/farmbench/engine/harvest.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/harvest-gates.ts` — present
- `src/farmbench/tools/registry-work-order-planting.ts` — present
- `src/farmbench/tools/registry-work-order-harvest.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — present
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` — present
- `src/farmbench/catalog/data/crops/winter_wheat.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Crop development` | yes |
| `lat.md/crops.md#Planting timing and weather losses` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/spatial-realism.md` | yes |
| `lat.md/spatial-realism.md#Field zones` | yes |

## Runtime probes (seed 1)

All probes run from the repo root with `bun`:

```
bun prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/probes/probe-01-orientation.seed1.ts
bun prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/probes/probe-02-chilling-accrual.seed1.ts
bun prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/probes/probe-03-development-gate.seed1.ts
bun prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/probes/probe-04-window-haircut.seed1.ts
bun prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/probes/probe-05-recovery.seed1.ts
```

| Probe | Method | Key result |
|---|---|---|
| `probe-01-orientation.seed1.ts` | Public dispatcher: `get_crop_guide`, `configure_machine`, `plant_field` at day 250, complete the plant work order, one real Night tick, `get_field_status`, `get_zone_detail`, `get_observation`, plus a whole-field contrast | Zoned plant → zone stands; `get_field_status` has `crop: null`, no chill readout; night tick credits 24 h; contrast readout `{hours: 24, requiredHours: 600, shortfallHours: 576}` |
| `probe-02-chilling-accrual.seed1.ts` | Pure band anchors + seed-1 calendar replay through `updateSoilWithFlux` (normal and +2..+12 °C arms) | 6.9 °C → 24 h, 7.0 °C → 3.6 h; normal 2 682 h, +10 °C 662 h, +12 °C 418 h |
| `probe-03-development-gate.seed1.ts` | Pure `stageForStandGdd` / `stageHoldForStand` / `vernalizationProgress`; zoned `advanceAllZones` + `harvestZone` | 599 h → vegetative; 600 h → mature; warm nights 360 h → `ZONE_NOT_MATURE`; cold release → 2 672 bu lot |
| `probe-04-window-haircut.seed1.ts` | `calibratedPlantingYieldFactor` table; real optimal vs late `plant_field`; `harvestGrade` inputs; `harvest_field` at year 0 and year 1 | plantingFitness 0.994 → 0.72; yieldPotential 64.9 → 47.0; year-0 harvest `OUTSIDE_HARVEST_WINDOW` (730-day horizon); year-1 OK |
| `probe-05-recovery.seed1.ts` | `terminate_crop` on stalled stand; `plant_field` replant; `plant_field` corn on failed stand; `harvestZone` + `sell_spot` | stalled → `NOT_A_COVER`; switch to corn → OK; corn lots 1 603 / 1 234 bu; sale +639 597 c |

## Existing regression coverage (source-verified)

- `tests/unit/engine/enh-zone-vernalization.test.ts` — warm nights keep the zone
  vegetative and unharvestable; cold nights release it; 96 % GDD without chill is
  not harvest-ready.
- `tests/unit/wheat-730d-replay.test.ts` — 730-day horizon, `OUTSIDE_HARVEST_WINDOW`
  at year 0, year-1 admission.
- `tests/unit/engine/enh-slice-06.test.ts` — one-hour-short hold vs requirement.

## Not probed / limitations

- The full 1 460-tick dispatcher year was not replayed (each tick ≈ 2–7 s in this
  sandbox). The calendar replay approximates the live tick's soil-temperature
  flux with the same `updateSoilWithFlux` function and the day's mean air
  temperature; microclimate and frost-adjusted air temperature are omitted.
- Sequential `endPhase` runs were limited to bounded windows around the relevant
  phases; no `season` or model-provider call was made.
- `get_field_status` `vernalizationProgress` / `vernalizationSatisfied` were
  verified on the whole-field contrast state; the exact JSON key set was not
  re-listed there (source lines 1096–1116 confirm them).

## Implementation verification (2026-12-30)

Targeted checks run after the implementation (no full-suite or golden
regeneration was run):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/warm-winter-vernalization-readiness.test.ts` | **11 pass, 0 fail** — F-01 zone/observation readouts, F-02 bounded-horizon refusal, F-03 chill-short termination, F-04 crop-guide parameters, F-06 planting-fitness grade cap, F-07/F-08 warm-share + non-vernalizing field, F-09 zoned replant advisory |
| `bun test tests/unit/engine/enh-slice-06b.test.ts` | **18 pass, 0 fail** — warm-soil rate and year-aware chill fallback |
| `bun test tests/unit/wheat-730d-replay.test.ts` | **3 pass, 0 fail** — 730-day horizon and year-2 settlement replay |
| `bun test tests/unit/engine/enh-zone-vernalization.test.ts` | **2 pass, 1 fail** — both vernalization tests pass; the remaining failure is the unrelated pinned zoned-corn stand hash |
| `bunx biome format --write` on all touched `src/` and test files | **exit 0**, 4 files reformatted |
| Fixed-seed lens check (`warm-winter-vernalization-farmer`, seed 3) | careful NAV 23,519,460 c vs control 22,598,293 c, **delta +921,167 c** |

Intentional golden deltas (not regenerated per operator instruction):
- `COUNTERFACTUAL_LENSES` grew from 120 to 121 (environmental 55 → 56); the
  committed baseline artifact still needs the normal golden refresh.
- `WARM_NIGHT_CHILL_SHARE` moved from 0.15 to 0.05.
