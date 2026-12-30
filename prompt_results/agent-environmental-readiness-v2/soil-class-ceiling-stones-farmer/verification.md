# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. Both static anchor checks and fixed-seed (`seed=1`) runtime probes were executed.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/soil-grading.ts#compactionUplift` | yes | yes | yes | 7 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 (re-export/consumer) |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | 3 |
| `src/farmbench/engine/soil.ts#slopePctForField` | yes | yes | yes | 12 |

## Source files cited

- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/soil-grading.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/scenario.ts` — present
- `src/farmbench/engine/yield.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/w3-read-tools.ts` — present
- `src/farmbench/tools/registry-work-order-lime.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/scheduler.ts` — present
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` — present
- `src/farmbench/runner/scenario-library.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/web-client.md` | yes |

## Runtime probes (`seed=1`, no live model provider)

| Probe | Result |
|---|---|
| `get_field_status {field_id:'F-001'}` | `OK`; `soilClass:"B"`, `stoneLoad:2`, `compaction:0`, `limeStatus:"none"` |
| `get_fields {}` | `OK`; field and zones carry `soilClass:"B"` |
| `get_soil_report {}` | `OK`; `soilClass:"B"`, `soilClassYieldMultiplier:0.85`, provenance `untracked`, lime `stale:false` |
| `get_soil_report {field_id:'F-001'}` | `VALIDATION_ERROR` (additional property) — F-03 |
| `get_observation {}` | `OK`; field exposes `soilClassMultiplier`, `stoneLoad:2`, `stoneBruiseRiskPct:8`, `stoneStrikeOddsPct:20`, `limeStale`, `limeAdvice` |
| `recommend_lime {targetPh:6.8}` | `VALIDATION_ERROR` — F-02 |
| `recommend_lime {}` | `VALIDATION_ERROR` (targetPh required) — F-02 |
| `plantZone` B vs A+ | `yieldPotentialPerAcre` 90.095 vs 105.994; `soilClassMultiplier` 0.85 vs 1 |
| `yieldPotential` B vs A+ | 170 vs 200 |
| `compactionUplift` wet(0.95) vs dry(0.4) | 0.1164 vs 0.0291; traffic lane 0.0582 |
| Max reachable WFPS (loam at field capacity; 300 mm rain) | 0.50, `wet=false` — F-01 |
| `stoneBruiseDockagePct` / `stoneQualityFactor` | load 3: 0.12; potato 0.82, corn 0.88; damage prob 0.3 |
| `limeStaleStatus` at day 284 | `stale:true`, `ceilingDragRetained:true`, factor 0.97 |
| Seeded stale-lime observation (`day 300`) | `limeStale:true`; `get_soil_report` `lime.stale:true` |
| `apply_lime` after buying `lime_capable_spreader` + kit and ordering lime | order created, queued `MACHINE_LAID_UP` (needs `unlay_machine`) |
| `runLensCounterfactual('soil-class-ceiling-stones-farmer','1',10)` | NAV delta `+52,377¢`, `pass:true`; seam is stoneLoad + soil N only |
| Full 365-day `runScriptedFarmYears('1',1,'dispatcher',{allFields:true})` | did not complete within the probe budget; not claimed |

## Summary

- Static anchors checked: 5; missing: 0; unexported: 0; zero-caller: 0.
- Static `lat.md` references unresolved: 0.
- Runtime probes executed: 14; failures recorded as findings F-01, F-02, F-03, F-04, F-05.
- No `src/`, test, catalog, config or `lat.md/` file was modified.

## Implementation verification (2026-12-30)

Targeted checks after applying the fixes. No full suite or reference regeneration was run.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/enh-slice-06.test.ts -t "wet-traffic compaction"` | Pass: 4 tests, wet base/uplift, dry base, lane half, heavy forced pass |
| `bun test tests/unit/engine/enh-slice-06.test.ts -t "zoned planting carries the field soil-class"` | Pass: 1 test, `plantZone` class `B` multiplier 0.85 caps yield potential |
| `bun test tests/unit/runner/soil-nutrient-dispatcher.test.ts -t "dispatcher: soil ceiling"` | Pass: 2 tests, provenance `provisional`, field-scoped `get_soil_report`, `recommend_lime` camel/snake, `stonePick` observation hint |
| `bun test tests/unit/w3-read-tools.test.ts -t "recommend_lime"` | Pass: 1 test |
| `bun test tests/unit/engine/soil-test.test.ts -t "latest result-available"` | Pass: 1 test, availability-date selector independent of array order |
| `bun test tests/unit/engine/enh-zoned-harvest-settlement.test.ts -t "F-04-12"` | Pass: 1 test, zoned stone dockage applied once through value |
| `bun test tests/unit/engine/zoned-harvest-parity.test.ts -t "stone dockage"` | Pass: 1 test, `valueFactor` ratio equals `stoneQualityFactor(2,'dry_bean')` |
| `bun test tests/unit/engine/soil-compaction.test.ts` | Pass: 1 test |
| `bun test tests/unit/wire-canonical-helpers.test.ts -t "soil grading aggregate"` | Pass: 1 test |
| `bun test tests/unit/engine/w8-environmental-readiness.test.ts -t "wet compaction is reachable"` | Pass: 1 test |
| `bun -e` probe: `get_soil_report {field_id:'F-001'}` / `{fieldId:'F-001'}` | Both `OK`, single field row |
| `bun -e` probe: `recommend_lime` with `targetPh`, `target_ph`+`field_id`, `buffer_ph` | All `OK` |
| `bun -e` probe: `get_observation {}` | `stonePick` hint present with `enablingTool: start_work_order`, `operation: stone_pick`, `requiredMachineKind: stone_picker`; `get_soil_report` lime exposes `daysUntilStale: 274` |
| `bun -e` probe: `runLensCounterfactual('soil-class-ceiling-stones-farmer','1',10)` | `pass: true`, `navDeltaCents: 187457`, seam `field.soilClass + field.stoneLoad + field.lime + soil N` |
| `bunx biome check` on touched files | No new syntax/type errors; remaining diagnostics are pre-existing unused-import/format warnings and organize-import order in touched files |

Intentional value changes recorded instead of regenerating goldens:
- `soil-class-ceiling-stones-farmer` lens delta changed from `52377` to `187457` (seed `1`, 10 days) because the lens now varies `soilClass` and stale-lime state.
- Class-table provenance now reports `provisional` rather than `untracked` after registering the five class constants in `source-register.ts` / `provisional.ts`.
- `docs/reference/scripted-year-baseline.json` was not regenerated (per operator directive).
