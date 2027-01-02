# Verification

## Method

- **Evidence class:** `source-verified` for every finding in this pass. No `runtime-probed` claims.
- **Reading set:** root `README.md`, `CHANGELOG.md`, all non-test `lat.md/*.md` (except
  `lat.md/tests/**` and `lat.md/.cache/**`), then current `src/` files cited per stage.
- **Not used to establish status:** `plans/`, `deferred/`, the earlier audit folders, committed
  reference artifacts, or the prior `river-surface-right` report.
- **Not run:** `bun test`, the full check chain, any live model provider, any fixed-seed dispatcher
  probe (not authorised for this pass).

## What was actually executed (read-only, no state mutation)

| Command | Purpose | Result |
|---|---|---|
| `cat src/farmbench/catalog/data/water/water.json` | confirm catalog row | `river_surface_right` matches prompt |
| `sed`/`rg` on `catalog/water.ts`, `engine/water-rights.ts`, `engine/water-operations.ts`, `tools/registry/water.ts`, `tools/registry/water-operations.ts`, `tools/registry/field-work-irrigation-gates.ts`, `engine/observe-alerts.ts`, `engine/observe.ts`, `engine/tile-drainage.ts`, `engine/agronomy*.ts`, `engine/scoring.ts`, `engine/state/invariants-*.ts` | trace symbols and callers | all cited symbols resolve and appear beyond their declaration |
| `bun -e "import {exportToolSchemas} …"` (pure schema projection) | verify registry construction has no duplicate tool names and inspect the closed schemas for `buy_water_right` / `get_water_status` | registry built cleanly; `get_water_status` schema excludes `plannedMm`/`plannedAcres` (RS-07); `buy_water_right` schema admits `years`, `acres`, `source_id`, `field_id`, `allow_capacity_regression` |

## Symbol-to-caller verification

| Claim | Grep result |
|---|---|
| `checkIrrigationFeasibility` live | `field-work-irrigation-gates.ts:64`, `observe-alerts.ts:4256` |
| `fieldWaterSetbackCheck` live at settlement | `water-rights.ts:1876`, `field-work-irrigation-gates.ts:79/97` |
| `fieldWaterBudgetView` live reader | `tools/registry/observability.ts:162/668` |
| `frostGuardActiveOn` live | `water-operations.ts:501`, `tools/registry/water-operations.ts:364`, `observe-views.ts:5014` |
| `applyWinteriseCompletion` live | `crop-completion.ts:1778`, `registry-work-orders.ts:2756` |
| `winterisationStatus` live | `observe-alerts.ts:1516`, `water-operations.ts`, `infrastructure.ts:648`, `field-work`/`water` tools |
| `burstPipeOutcome` live | `agronomy-field-weather.ts:259`, `agronomy-charges.ts:49`, `infrastructure.ts:708` |
| `applyBurstToField` / `clearBurstFromField` live | `agronomy.ts:2391`, `water-operations.ts:1028/1081`, `infrastructure.ts:761` |
| `pipeBurstIrrigationGate` / `applyBurstFromField` live | `water-rights.ts:732`, `applyIrrigateCompletion` |
| `repair_burst_pipe` live | `tools/registry/infrastructure.ts:684` |
| `advanceWaterOpsNight` live | `engine/labor-system.ts:578`, `engine/agronomy.ts:1294` |
| `waterOpsAlerts` live | `observe-views.ts:7632`, `tools/registry/water-operations.ts:389` |
| `tileDrainageForSoilWater` live | `agronomy-field-weather.ts:306` |
| `drainedWaterloggingFactor` live | `agronomy.ts:1858`, `spatial-nutrients-spray-health.ts:466` |
| `drainageTrafficabilityGain` live | `tile-drainage.ts:922` |
| `effectiveDrainageCoefficientMmPerDay` live | `agronomy-field-weather.ts:198/200/306`, `scoring.ts:833`, `observe.ts:6108`, `observe-views.ts:5661` |
| `irrigationStageWeight` live | `water-rights.ts` (`applyIrrigateCompletion`), `irrigationWindowAdvice` |
| `pivotUniformityFactor` / `walkPivotInspection` live | `water-rights.ts:1885`, `field-work.ts` (`inspect_pivot`), `observe-alerts.ts:4277` |
| `sensorIrrigationAdvice` live | `tools/registry/crop-animal-expansion.ts:345` (`schedule_irrigation`) |
| `setVariableIrrigation` live | `tools/registry/crop-animal-expansion.ts:305`, `engine/imagery.ts` |
| `yield.ts#waterStressFactor` advisory-only | no production settlement caller found; referenced only through diagnostics/labels |

## Limits

- Source-only: an impossibility or mis-wiring can be proven from source, but runtime success,
  seeded behaviour and economic outcomes cannot be.
- The `bun -e` schema projection imported the registry in a read-only process; it did not mutate
  state, run a tick, or contact a provider.
- All counts and citations reflect the working tree on 2026-12-29.

## Post-implementation verification (2027-01-02)

Targeted checks only (no full suite, no golden/reference regeneration). The working tree is shared
with concurrent entity-readiness workers, so several files differ from the audited snapshot.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/water-river-surface-right.test.ts` | **16 pass, 0 fail** (RS-02..RS-12 regressions) |
| `bun test tests/unit/engine/water-rights.test.ts tests/unit/engine/enh-water-service-status.test.ts` | **10 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/water-domestic-well.test.ts tests/unit/entity-readiness/water-irrigation-window-and-energy.test.ts tests/unit/entity-readiness/water-frost-and-winterisation.test.ts` | **35 pass, 0 fail** |
| `bun test tests/unit/water-fixes-drought-acquisition.test.ts tests/unit/water-fixes-tariff-observation.test.ts tests/unit/water-fixes-setback-tile.test.ts` | **20 pass, 2 fail** — both failures pre-date this remediation and are unrelated to the river-surface changes: `water-fixes-setback-tile` WF-02 expects the canonical opening to have missing setback distances (the opening now seeds them from parcel features), and WF-14 expects a nightly tile drain that a concurrent tile-drainage edit does not produce. No assertion in this file touches the RS-02..RS-12 code paths. |
| `bun test tests/unit/entity-readiness/water-river-surface-right.test.ts tests/unit/crossfixes-observation.test.ts` | **22 pass, 2 fail** — `crossfixes-observation` failures are unrelated certification/postharvest hints from other concurrent edits. |
| `./node_modules/.bin/biome check src/farmbench/engine/water-rights.ts src/farmbench/engine/observe-alerts.ts src/farmbench/engine/scoring.ts tests/unit/entity-readiness/water-river-surface-right.test.ts` | **0 errors** (14 pre-existing warnings in the shared engine files; my test file formatted cleanly with `--write`) |
| `lat check` | 335 pre-existing shared-tree errors across other workers' `lat.md` edits; **no error references `lat.md/catalog-domains.md`** (the file edited for RS-11) |

### Files changed by this remediation

- `src/farmbench/engine/water-rights.ts` — exclusive expiry predicate in `ensureFieldWater`,
  `checkIrrigationFeasibility`, `applyIrrigateCompletion`; integer-litre `volumeMl` with clamped
  `usedMl`; surface-aware `WELL_CAPACITY_EXCEEDED` prose.
- `src/farmbench/engine/observe-alerts.ts` — drought-aware `waterService.status`; `waterBudget.remainingLitres`
  honours drought/curtailment; exclusive expiry check in the observation.
- `src/farmbench/engine/scoring.ts` — `waterRightCapitalCents` expiry predicate aligned to `<=`.
- `lat.md/catalog-domains.md` — `selectWaterSource` prose corrected to the drought-adjusted filter.
- `tests/unit/entity-readiness/water-river-surface-right.test.ts` — new regression suite.

No golden/reference artifacts were regenerated (prohibited for this pass); see the findings file for
the affected artifact classes.
