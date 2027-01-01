# Verification

Method and evidence log for the 2026-12-29 re-derivation against the current `src/` and `lat.md/`
tree.

## Method

- **Read order**: root `README.md` + `CHANGELOG.md`, then every non-test `lat.md/*.md` (excluding
  `lat.md/tests/**` and `lat.md/.cache/**`), then the implementation from `TOOL_REGISTRY` down
  through `providerVisibleTools` → `exportToolSchemas` → `availableToolsForState` →
  `validateToolArgs` → `normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night
  → observation/alert → ledger/NAV → invariants.
- **Evidence classes**: `source-verified` (all claims below), `committed-artifact` (the in-repo
  unit test read but not executed), `runtime-probed` (**none**), `historical` (prior-audit
  F27-01 lead only).
- **No source changes**: no `src/`, test, catalog, config or `lat.md/` file was edited; `prior/`
  and `probes/` do not exist and were not created.
- **Not run**: `bun test`, the full check chain, and any live model provider.

## Fixed frame

| Parameter | Value |
|---|---|
| Seed | not executed (static audit; no dispatcher probe) |
| Ruleset | `realism_v1` |
| Difficulty | `standard` |
| Opening | default `buildStartingState` (40-ac `home_place_40` lease, `F-001`, two opening strip zones + `gridRef`) |
| Horizon | 365 days (4 phases/day, 1,460 ticks) |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/water.ts#waterToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/water-rights.ts#acquireWaterRight` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` | yes | yes | yes | 6 |
| `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` | yes | yes | yes | 5 |
| `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion` | yes | yes | yes | 5 |
| `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 12 |
| `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` | yes | yes | yes | 6 |
| `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` | yes | yes | yes | 4 |
| `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` | yes | yes | yes | 6 |
| `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` | yes | yes | yes | 7 |
| `src/farmbench/engine/water-operations.ts#armFrostProtection` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` | yes | yes | yes | 5 |
| `src/farmbench/engine/water-operations.ts#servicePivot` | yes | yes | yes | 5 |
| `src/farmbench/engine/water-operations.ts#setDrainageOutlet` | yes | yes | yes | 3 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 6 |
| `src/farmbench/engine/water-rights.ts#frostProtectionOutcome` | yes | yes | yes | 4 |
| `src/farmbench/engine/water-rights.ts#winterisationStatus` | yes | yes | yes | 17 |
| `src/farmbench/engine/water-rights.ts#burstPipeOutcome` | yes | yes | yes | 8 |
| `src/farmbench/engine/yield.ts#etDeficitYieldFactor` | yes | yes | yes | 7 |
| `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes | 8 |
| `src/farmbench/engine/soil.ts#waterStress` | yes | yes | yes | 133 |
| `src/farmbench/engine/soil.ts#isTrafficable` | yes | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 50 |
| `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 8 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 50 |
| `src/farmbench/engine/water-rights.ts#boundedFieldSetback` | yes | yes | yes | 4 |
| `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-rights.ts#withFieldSetbacks` | yes | yes | yes | 3 |

All 40 anchors resolve, are exported, and appear beyond their declaration. The post-remediation
symbols (`boundedFieldSetback`, `frostHarvestGateForField`, `withFieldSetbacks`) have live
callers: `withFieldSetbacks`/`boundedFieldSetback` from `set_field_setbacks` and the opening
scenario; `frostHarvestGateForField` from the perennial-block harvest path.

## Source files cited

- `src/farmbench/engine/crop-zone-commit.ts` (new finding surface: `applyZoneDECommit`).
- `src/farmbench/engine/scheduler/index.ts` (new finding surface: deGated/deZoned skip).
- `src/farmbench/engine/scenario.ts`, `src/farmbench/engine/run-config.ts` (frame, opening).
- `src/farmbench/engine/water-rights.ts`, `water-operations.ts`, `variable-irrigation.ts`,
  `sensor-irrigation.ts`, `crop-completion.ts`, `agronomy.ts`, `agronomy-field-weather.ts`,
  `agronomy-charges.ts`, `labor-system.ts`, `yield.ts`, `soil.ts`, `observe.ts`,
  `observe-views.ts`, `observe-alerts.ts`, `scoring.ts`, `elevator.ts`,
  `state/invariants-sensing-marketing-water.ts`.
- `src/farmbench/tools/registry/water.ts`, `water-operations.ts`, `crop-animal-expansion.ts`,
  `field-work.ts`, `field-work-irrigation-gates.ts`, `observability.ts`, `infrastructure.ts`,
  `advanced-systems.ts`, `finance.ts`, `observe.ts`, `markets-tool-sell-spot.ts`,
  `market-channels.ts`, `markets-specialty.ts`, `logistics.ts`, `markets.ts`;
  `src/farmbench/tools/registry.ts`, `registry-types.ts`, `registry-work-orders.ts`,
  `registry-work-order-planting.ts`, `registry-work-order-zones.ts`,
  `input-schema-fallbacks.ts` (+ `.json`), `src/farmbench/runner/tool-validation.ts`,
  `src/farmbench/runner/dispatcher.ts`.
- Catalog data read: `src/farmbench/catalog/data/water/water.json`,
  `src/farmbench/catalog/data/parcels.json`, `src/farmbench/catalog/data/crops/corn.json`.

## Arithmetic proofs (source-verified)

1. **Zoned bypass (IRR-01).** `ZONE_DE_OPS` contains `'irrigate_run'`; the scheduler treats any
   completed `irrigate_run` on a field with `zones.length > 0` as `deGated && deZoned`, calls
   `applyZoneDECommit` per zone (which only writes `zoneSoils[].waterMm`/`saturation`) and skips
   `applyCropWorkOrderCompletion`. `buildStartingState` always creates two opening zones on
   `F-001`. Therefore no `usedMl`, `IRR-` event, `utilities` debit, or `field.soil.waterMm`
   change occurs on the default opening field.
2. **Water amplification (IRR-02).** `volumeMl = appliedMm × acres × 4046.8564224 / 1e6`;
   `effectiveMm = appliedMm × weightedMeanFactor × stageWeight × uniformity × setback`.
   `corn:flowering` stage weight = 1.5 and a max VRI factor 1.5 on all zones gives
   `1.5 × 1.5 = 2.25` soil mm per charged mm.
3. **Cost stack (rights).** `cost = annual_limit_ml × 2500 × years + max_flow_lpm × 100 × years
   + field.acres × 1000`.
   - 40 ac + `river_surface_right` (80 ML, 420 LPM) = 200,000 + 42,000 + 40,000 = **282,000 c**;
     water-right NAV = 40 × 1,000 = **40,000 c**.
   - 40 ac + `domestic_well` (25 ML, 150 LPM) = 62,500 + 15,000 + 40,000 = **117,500 c**.
4. **Well capacity.** `wellCapacityMm = capacityLpm × 1440 × (condition/100) × droughtAvailability
   / (acres × 4046.8564224)`.
   - lazy home-yard default well = `min(3000, 25e6/(365×1440)) = 47.56 LPM` → **0.423 mm/day**
     at 40 ac (25 ML = 154.4 mm/yr);
   - purchased river right = `round(420×0.75) = 315 LPM` → **2.80 mm/day** at 40 ac, 80 ML =
     **494.2 mm/yr**; domestic = `round(150×0.92) = 138 LPM` → **1.23 mm/day**.
5. **Energy.** 80 ML × (0.9 kWh/ML ÷ 0.65) × 11 c/kWh = **≈1,218 c/yr**; 25 ML ≈ **608 c/yr**.
6. **Burst vs winterise.** 6,000 c winterisation vs 65,000 c repair + 21 disabled days.
7. **VRI test contradiction (IRR-03).** The committed test expects
   `effectiveMm(Z1) = 100 × 60/100 × 0.5 = 30` and `Z2 = 100 × 40/100 × 1.5 = 60`; current
   `settleVariableIrrigation` returns `100 × 0.5 = 50` and `100 × 1.5 = 150`.

## Anchors unresolved / blockers

- None of the 40 prompt-cited anchors is missing or unexported.
- **Blocker:** runtime behaviour could not be probed. The prompt permits a fixed-seed public
  dispatcher probe only with explicit operator authorization, which was not supplied. All
  execution/effectiveness/settlement claims are therefore `source-verified`, never
  `runtime-probed`, and the economic result is not demonstrated.

## Prior-audit mapping

- **F27-01 (High, "still open" in the prompt notes):** re-derived. As worded — "`settleVariableIrrigation`
  acreage-weights zone depth but charges rights for the full ordered millimetres" — it **does not
  reproduce** in current source: commit `2bd5e8f` changed per-zone settlement to apply the full
  ordered depth to every zone. The surviving paid-vs-delivered mismatch is recorded as **IRR-02**
  (High), and the stale committed test as **IRR-03** (High).

---

## Implementation verification (2026-12-31)

Environment: `/workspace/farmer-bench`, `bun 1.5.0`, all commands wrapped in `timeout 180`.

Commands run and exact results:

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-irrigation-water-rights-farmer.test.ts` | 15 pass / 0 fail (53 expect calls) |
| `bun test tests/unit/engine/dryland-water-limited-stress.test.ts` | 3 pass / 0 fail |
| `bun test tests/unit/engine/irrigation-winter-frost.test.ts` | 8 pass / 0 fail |
| `bun test tests/unit/engine/v3-water-irrigation-fixes.test.ts` | 11 pass / 0 fail |
| `bun test tests/unit/engine/water-operations.test.ts` | 13 pass / 0 fail |
| `bun test tests/unit/engine/precision-p2-fixes.test.ts` | 4 pass / 3 fail — VRI test passes; 3 pre-existing failures unrelated (management-zone source `zones`, fertigation zone rates, spray below-threshold code) |
| `bun test tests/unit/engine/nutrients-manure-irrigation.test.ts` | pivot-uniformity tests pass; 6 pre-existing unrelated frost-gate failures |
| `bun test tests/unit/final-assets-water.test.ts` | 7 pass / 3 fail — pre-existing (`PRECONDITION_FAILED` trafficability on opening day; missing `plan-prompt/*.md`) |
| `bunx biome check <11 touched source/test files>` | exit 0; 0 errors, 13 pre-existing warnings |
| `lat check` | exit 0; 278 pre-existing repo-wide errors, none for the edited `lat.md/land-water.md` stage-weight line |

New regression coverage:

- `tests/unit/agent-readiness-v6-irrigation-water-rights-farmer.test.ts` — IRR-01 through IRR-11.
- Updated stale contract tests: `tests/unit/engine/precision-p2-fixes.test.ts` (IRR-03),
  `tests/unit/engine/irrigation-winter-frost.test.ts` (IRR-02 stage weight),
  `tests/unit/engine/dryland-water-limited-stress.test.ts` (IRR-05 `test_well`).

Not run (per instructions): full test suite, directory-wide sweeps, whole-repo typechecks, builds,
benchmarks, and golden regeneration. No golden/reference artifact was made stale by these changes.
