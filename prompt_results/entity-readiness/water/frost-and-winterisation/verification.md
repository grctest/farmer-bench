# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree (`git status`/`git log` could not run — dubious-ownership guard; no history
evidence was relied on). No runtime probe was run. All rows are
`source-verified`.

## Evidence classes

| Class | Used |
|---|---|
| `source-verified` | yes — all anchor, handler, caller and arithmetic checks |
| `committed-artifact` | not relied on for status (prior reports overwritten) |
| `runtime-probed` | no |
| `historical` | only for prior finding IDs (FW-01/FW-05/WF-08) |

## Fixed-seed fixture (recorded, not executed)

- Seed `frost-audit-05`, standard run ruleset, canonical `buildStartingState`
  opening, 365-day horizon repeated for a second season.
- A public-dispatcher probe needs explicit operator authorization; none was run.
- Therefore no claim of 365-day runtime success or profitability is made.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller / disposition |
|---|---|---|---|---|
| `src/farmbench/catalog/water.ts#loadWaterCatalog` | yes | yes | yes | catalog bundle |
| `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability` | yes | yes | yes | `selectWaterSource`, `water-rights.ts`, `get_water_status` |
| `src/farmbench/catalog/water.ts#waterSourceReliableFlowLpm` | yes | yes | yes | `waterSourceDailyCapacityLpm`, `buy_water_right` |
| `src/farmbench/catalog/water.ts#waterSourceCostCents` | yes | yes | yes | `selectWaterSource` sort, `get_water_status` |
| `src/farmbench/catalog/water.ts#selectWaterSource` | yes | yes | yes | `get_water_status`, `observe-alerts.ts` |
| `src/farmbench/engine/water-rights.ts#acquireWaterRight` | yes | yes | yes | `buy_water_right` |
| `src/farmbench/engine/water-rights.ts#wellCapacityMm` | yes | yes | yes | `checkIrrigationFeasibility`, `applyIrrigateCompletion`, `get_water_status`, `observe-alerts.ts` |
| `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` | yes | yes | yes | `assertIrrigationOrderGates`, observation probe |
| `src/farmbench/engine/water-rights.ts#irrigationVolumeLitres` | yes | yes | yes | `irrigationEnergyKwh`, `applyIrrigateCompletion` |
| `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents` | yes | yes | yes | `applyIrrigateCompletion`, `get_water_status` |
| `src/farmbench/engine/water-rights.ts#irrigationStageWeight` | yes | yes | yes | `irrigationWindowAdvice`, `applyIrrigateCompletion` |
| `src/farmbench/engine/water-rights.ts#pivotUniformityFactor` | yes | yes | yes | `walkPivotInspection`, `applyIrrigateCompletion`, observation |
| `src/farmbench/engine/water-rights.ts#walkPivotInspection` | yes | yes | yes | `applyIrrigateCompletion`, `inspect_pivot` |
| `src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY` | yes | yes | yes | `winterisationStatus` and status/observation |
| `src/farmbench/engine/water-rights.ts#winterisationStatus` | yes | yes | yes | tick burst check, status tools, alerts, observation |
| `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion` | yes | yes | yes | `crop-completion.ts`, `createWinteriseIrrigationWorkOrder` |
| `src/farmbench/engine/water-rights.ts#frostPlantingGate` | yes | yes | yes | `registry-work-order-planting.ts` (lines 199+), observation |
| `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS` | yes | yes | yes | `frostPlantingGate`, `water-operations.ts`, `perennial-blocks.ts` |
| `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` | yes | yes | yes | single hardiness table (re-export from `weather.ts`) |
| `src/farmbench/engine/water-rights.ts#frostProtectionOutcome` | yes | yes | yes | `advanceWaterOpsNight` |
| `src/farmbench/engine/water-rights.ts#FROST_PROTECTION_COST_CENTS` | yes | yes | yes | `armFrostProtection`, `water-operations` registry |
| `src/farmbench/engine/water-rights.ts#burstPipeOutcome` | yes | yes | yes | `agronomy-field-weather.ts`, `agronomy-charges.ts`, `repair_burst_pipe` |
| `src/farmbench/engine/water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS` | yes | yes | yes | burst settle, status, alerts |
| `src/farmbench/engine/water-rights.ts#BURST_REPAIR_WINDOW_DAYS` | yes | yes | yes | `burstPipeOutcome`, alert copy |
| `src/farmbench/engine/water-rights.ts#pipeBurstIrrigationGate` | yes | yes | yes | `applyBurstFromField` |
| `src/farmbench/engine/water-rights.ts#applyBurstToField` | yes | yes | yes | `agronomy.ts` Night stamp |
| `src/farmbench/engine/water-rights.ts#clearBurstFromField` | yes | yes | yes | `repair_burst_pipe` |
| `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck` | yes | yes | yes | `applyIrrigateCompletion`, `assertIrrigationOrderGates` |
| `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView` | yes | yes | yes | `get_field_status` (observability.ts) |
| `src/farmbench/engine/water-rights.ts#frostGuardActiveOn` | yes | yes | yes | `advanceWaterOpsNight`, status, observation |
| `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` | yes | yes | yes | `agronomy.ts` night, `labor-system.ts#runNightDomainPasses` |
| `src/farmbench/engine/water-operations.ts#armFrostProtection` | yes | yes | yes | `manage_water_ops action:frost` |
| `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | yes | yes | yes | `tools/registry/perennial-blocks.ts` (live) |
| `src/farmbench/engine/water-operations.ts#MAX_FROST_ARMS_PER_NIGHT` | yes | yes | yes | `armFrostProtection`, `manage_water_ops status` |
| `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` | yes | yes | yes | `set_variable_irrigation` |
| `src/farmbench/engine/variable-irrigation.ts#variableIrrigationFactor` | yes | yes | yes | `applyIrrigateCompletion` |
| `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` | yes | yes | yes | `schedule_irrigation` |
| `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` | yes | yes | yes | `agronomy-field-weather.ts` soil settlement |
| `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor` | yes | yes | yes | agronomy yield quality |
| `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain` | yes | yes | yes | tile-drainage / trafficability |
| `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | yes | yes | yes | `dailyTileDrainageMm`, status, observation |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | tick loop, asserts invariants each tick |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observation |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | all water/energy/repair postings |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | `runTick`, `assertWater`/`assertWaterOpsState` |
| `src/farmbench/engine/scoring.ts#waterRightCapitalCents` | yes | yes | yes | NAV/scoring |

## Key source files cited

- `src/farmbench/engine/water-rights.ts` — present, 2257 lines
- `src/farmbench/engine/water-operations.ts` — present, 1185 lines
- `src/farmbench/engine/agronomy-field-weather.ts` — present
- `src/farmbench/engine/agronomy-charges.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/crop-kill-gates.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/tile-drainage.ts` — present
- `src/farmbench/engine/variable-irrigation.ts` — present
- `src/farmbench/engine/sensor-irrigation.ts` — present
- `src/farmbench/catalog/water.ts` + `catalog/data/water/water.json` — present
- `src/farmbench/tools/registry/water.ts` — present
- `src/farmbench/tools/registry/water-operations.ts` — present
- `src/farmbench/tools/registry/infrastructure.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry-work-order-planting.ts` — present
- `src/farmbench/tools/registry/crop-animal-expansion.ts` — present
- `src/farmbench/tools/registry/perennial-blocks.ts` — present
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/work-order-planning.ts` — present

## lat.md references resolved

| File | Resolved |
|---|---|
| `README.md`, `CHANGELOG.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

## Contract checks performed (source-verified)

- Registry uniqueness: `TOOL_REGISTRY` throws on duplicate tool names; no shadow
  registration for `get_water_status`, `buy_water_right`, `irrigate_field`,
  `winterise_irrigation`, `get_winterisation_status`, `repair_burst_pipe`,
  `manage_water_ops`, `inspect_pivot`, `set_variable_irrigation`,
  `schedule_irrigation`.
- Phase gating: `buy_water_right`, `irrigate_field`, `winterise_irrigation`,
  `repair_burst_pipe`, `manage_water_ops`, `set_variable_irrigation`,
  `schedule_irrigation` are `M/A/E`; `get_water_status`,
  `get_winterisation_status`, `inspect_pivot` are `*`.
- Schemas: `manage_water_ops` exposes the nine-action enum (`WATER_OPS_ACTIONS`)
  and admits `fieldId/field_id`, `herdId/herd_id`, `mode`, `targetDay/target_day`,
  `forecastMinC/forecast_min_c`; `repair_burst_pipe` and
  `get_winterisation_status` derive closed schemas from the fallback table and
  required-alternative table (`fieldId`/`field_id`).
- Alias normalization: `TOOL_ARG_ALIASES` + `normalizeToolArgKeys` maps
  `well_id`, `source_id`, `field_id` before handlers.
- Argument refusal: `buy_water_right` echoes a caller `acres` in `ignoredArgs`
  (right and price always use `field.acres`); caller `energyCostCentsPerKwh` is
  echoed, never settled.
- Availability: no `available` predicate blocks the water tools; prerequisites are
  state-based (right/soil/asset gates run inside the handlers), so a correct agent
  can reach the enabling tool without forged values.
- Persistence: `winterisedYearIndex`/`winterisedDay`/`burstUntilDay` are persisted
  field fields; `assertStateInvariants` runs them through `optionalDate` and
  `assertWater`/`assertWaterOpsState`. `burstUntilDay` is not separately bounded,
  but `isYear`/date checks do not fail for the derived values.

## Arithmetic re-derived (no runtime)

For a 40-acre pivot field, `domestic_well`:

- `irrigationVolumeLitres(100, 40)` = 100 × 40 × 4,046.8564224 = 16,187,425.7 L
  (16.187 ML).
- Energy at 1.8 kWh/ML and 0.65 pump efficiency: 16.187 × 1.8 / 0.65 ≈ 44.8 kWh.
- At 12¢/kWh: `irrigationEnergyCostCents` ≈ 538¢.
- Right purchase (1 year): 25×2,500 + 150×100 + 40×1,000 = 117,500¢.
- Winterisation: 6,000¢ vs burst repair 65,000¢ (asymmetric by design).

These are unit arithmetic only; they do not establish entity profitability.

## Summary

- Source anchors checked: 50+, missing: 0, zero-caller live anchors: 0.
- Findings: 2 Medium, 4 Low, 0 High, 0 Critical.
- Runtime: not probed. Overall verdict (2026-12-29 audit): **Partially functional** (superseded by the 2026-01-02 implementation verification below).

---

## Implementation verification (2026-01-02)

Commands run against the fixed tree, with results:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/water-frost-and-winterisation.test.ts` | **10 pass, 0 fail** (33 expect calls) — new FW05-01..FW05-06 regressions |
| `bun test tests/unit/water-fixes-tariff-observation.test.ts` | **9 pass, 0 fail** |
| `bun test tests/unit/catalog/cross-references.test.ts tests/unit/entity-readiness/water-domestic-well.test.ts` | **13 pass, 0 fail** (catalog still validates; domestic-well regressions unaffected by the reclaimed row) |
| `bun test tests/unit/w3-read-tools.test.ts` | **11 pass, 0 fail** |
| `bun test tests/unit/engine/enh-slice-21.test.ts tests/unit/w3-land-water.test.ts` | **20 pass, 1 fail** — the failure is `CL-01/CL-04/CL-06/CL-07 land enterprises > NAV bucket exposes a haircut key and the contract value` (land-enterprise NAV bucket returns 0, unrelated to water; pre-existing shared-tree issue). Both `selectWaterSource` drought tests pass with the reclaimed row. |
| `bun test tests/unit/water-fixes-winterisation.test.ts` | **7 pass, 3 fail** — all three fail on the shared-tree `hasIrrigationSystem` now treating `parcelSupportsIrrigation(parcelFeatures)` (canonical opening field `home_yard`) as an irrigation system: `winterise defaults its target from state and refuses dryland`, `servicePivot refuses a dryland field even with a home_yard parcel feature`, and `observation dueCount ignores dryland fields past the deadline`. These pre-date this worker's edits; the FW05-03 dueCount/alerts invariant holds in the new regression. |
| `bunx biome check <13 touched files>` | **0 errors** (23 pre-existing warnings: noShadow / noUnusedImports etc.) |
| `bun run types` | **environment-limited** — `tsc --noEmit` did not complete within a 300 s timeout and was terminated (SIGTERM); no type error was emitted before termination. |

No `lat.md` file changed, so `lat check` was not run.

Known golden/reference impact: `src/farmbench/catalog/data/water/water.json` gained
a third source row, so any committed golden or reference artifact that snapshots
the count or ordering of `catalog.water.sources` (including the `get_water_status`
`sources[]` list) will differ. Those artifacts were **not** regenerated (per
instruction); a golden refresh would be needed to compare them.

