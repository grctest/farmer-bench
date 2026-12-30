# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed-seed
runtime probes.

## Evidence classes

| Class | Meaning |
|---|---|
| `runtime-probed` | Executed against the current tree through the public dispatcher or named engine functions. |
| `source-verified` | Read directly in the current `src/` file named in the text. |
| `doc-verified` | Read directly in the current `lat.md/` file named in the text. |
| `not-probed` | Asserted from source only; no runtime run in this pass. |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/water-rights.ts#droughtSeverityForState` | yes | yes | yes | 24 |
| `src/farmbench/engine/water-rights.ts#wellCapacityMm` | yes | yes | yes | 7 |
| `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` | yes | yes | yes | 6 |
| `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/water-rights.ts#irrigationEnergyKwh` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` | yes | yes | yes | 4 |
| `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView` | yes | yes | yes | 3 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 97 |
| `src/farmbench/engine/weather.ts#weatherYearFor` | yes | yes | yes | 1 |
| `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | yes | 11 |
| `src/farmbench/engine/agronomy.ts#etWaterQualityFactor` | yes | yes | yes | 2 |
| `src/farmbench/engine/events.ts#droughtActiveForState` | yes | yes | yes | 22 |

`weatherYearFor` still has a single occurrence (its declaration); it is not used by this
lens and is carried forward only as a pre-existing zero-caller note.

## Source files cited

- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/water-operations.ts` — present
- `src/farmbench/engine/water-rights.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/tools/registry/water.ts` — present
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/catalog/water.ts` — present

## lat.md references

| Reference | Resolved | Evidence |
|---|---|---|
| `lat.md/land-water.md#Water rights` | yes | `doc-verified` |
| `lat.md/land-water.md#Irrigation timing` | yes | `doc-verified` |
| `lat.md/weather.md#Climate regimes` | yes | `doc-verified` |
| `lat.md/crops.md#Yield and harvest` | yes | `doc-verified` |
| `lat.md/crops.md#Yield formation and stress` | yes | `doc-verified` |
| `lat.md/scoring.md` | yes | `doc-verified` |

## Runtime probes

```
bun prompt_results/agent-environmental-readiness-v2/drought-well-capacity-irrigation-supply-farmer/probes/probe-readout-gates-energy.seed1.ts
bun prompt_results/agent-environmental-readiness-v2/drought-well-capacity-irrigation-supply-farmer/probes/probe-profit.seed13.ts
```

Both exited 0 and wrote `probes/*.out`. Highlights:

| Check | Result | Class |
|---|---|---|
| `droughtSeverityForState` low/medium/high/expired | 0.4 / 0.7 / 1 / 0 | `runtime-probed` |
| Caller `droughtSeverity:0` on `irrigate_field` | `VALIDATION_ERROR` (schema closed); state gate still refuses | `runtime-probed` |
| `get_water_status` drought capacity 1.228 → 0.921 mm | yes | `runtime-probed` |
| `get_water_status` `{plannedMm,plannedAcres}` | `VALIDATION_ERROR` additional properties (F-03) | `runtime-probed` |
| `irrigate_field` 1.0 mm under severity 1 | `WELL_CAPACITY_EXCEEDED` + `enablingTool` | `runtime-probed` |
| `irrigate_field` 0.5 mm under severity 1 / 1.0 mm no drought | `OK` | `runtime-probed` |
| Clamped 1.0 mm order settlement | applied 0.92071 mm, `IRRIGATION_CAPACITY_CLAMPED`, 1 posting of 5 c | `runtime-probed` |
| Same 0.5 mm pass: drought vs no drought | 0.224134 kWh / 3 c both → no uplift (F-02) | `runtime-probed` |
| Whole-field drought vs no-drought quality | 0.58332 → 0.35391, −$1,113.73 revenue | `runtime-probed` |
| Zoned (default) drought vs no-drought quality | 0.95081 → 0.95081 (F-01) | `runtime-probed` |
| Seed 13 natural drought event | day 127 evening (RNG roll) | `runtime-probed` |

## Test suite evidence

`bun test tests/unit/water-fixes-tariff-observation.test.ts tests/unit/water-fixes-drought-acquisition.test.ts tests/unit/engine/water-rights.test.ts`

- 15 pass, **1 fail**: `WF-08 feasibility sees the drought cut > an over-limit pass is refused at order time under drought` (`tests/unit/water-fixes-tariff-observation.test.ts:158`). The fixture uses a surface right and expects the well 0.75 factor; the live source-graded surface cut returns 0 at severity 1 (F-05).
- No test asserts a drought pumping-energy uplift (supports F-02).
- No test asserts zoned ET-deficit parity (supports F-01).

## Summary

- Anchors checked: 13
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes executed: 2 (fixed seeds 1 and 13)
- Failing existing tests: 1 (`WF-08`)


## Post-implementation targeted commands

Implemented 2026-12-30. Targeted checks only (no full suite, no golden regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/water-fixes-tariff-observation.test.ts tests/unit/water-fixes-drought-acquisition.test.ts tests/unit/engine/water-rights.test.ts` | 16 pass, 0 fail (WF-08 fixed; new F-01/F-02/F-03/F-04/F-06 tests pass) |
| `bun test tests/unit/engine/enh-slice-10.test.ts tests/unit/engine/enh-slice-10b.test.ts` | 27 pass, 0 fail (existing water-status/observation assertions stay green) |
| Seed-1 probe re-run to `/tmp` (original `probes/*.out` left untouched) | `climateRegimeOnly` = 1; `plannedMmCall` OK with `projectedEnergyCostCents` = 5; drought `settledCostCentsPerMl` = 44.86; same 0.5 mm pass 0.224134 → 0.302580 kWh and 3 → 4 cents; clamped settlement 7 cents |
| Seed-13 probe re-run to `/tmp` | Zoned 0.93416 → 0.85195 (`qualityDelta` −0.08221), revenue 453,527 → 413,617 cents; whole-field unchanged 0.58332 → 0.35391 |
| `bunx biome check` on touched files | Clean except a pre-existing format warning in `src/farmbench/tools/registry/water.ts` (`ignoredOverrides`, ~line 690) unrelated to this change |

Implementation anchors:

- F-01: `src/farmbench/engine/agronomy.ts` — `etActualByField`/`irrigatedByField`; `qualityForZone` now calls `etWaterQualityFactor`.
- F-02: `src/farmbench/engine/water-rights.ts` — `DROUGHT_ENERGY_UPLIFT_PCT`, `droughtEnergyUpliftFactor`, `irrigationEnergyKwh`/`irrigationEnergyCostCents`, `applyIrrigateCompletion`.
- F-03: `src/farmbench/tools/registry/water.ts` — `get_water_status` `inputSchema`; `src/farmbench/tools/input-schema-fallbacks.ts` — audited honoured keys.
- F-04: `src/farmbench/engine/water-rights.ts#droughtSeverityForState` — climate-regime baseline (verified present).
- F-05: `tests/unit/water-fixes-tariff-observation.test.ts` — WF-08 well fixture + surface-zero case.
- F-06: `src/farmbench/engine/observe.ts` / `observe-alerts.ts` — `droughtAdjustedWellCapacityLpm`, `settledCostCentsPerMl`, `droughtEnergyUpliftPct`, `droughtEnergyUpliftFactor`.
