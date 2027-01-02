# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime probe was run. Evidence classes: `source-verified` for every claim below;
`historical` where a prior finding ID is referenced; `runtime-probed` = none.

## Evidence summary

| Check | Result |
|---|---|
| Prompt source anchors resolved | 16/16 |
| Zero-caller anchors | 0 |
| Unexported anchors | 0 |
| Duplicate water tool registrations | 0 |
| Placeholder/shadow water registrations | 0 |
| `lat.md` files read (all non-test, excluding `lat.md/tests/**`, `lat.md/.cache/**`) | resolved |
| Runtime probe | **not performed** |
| Fixed-seed / ruleset / opening scenario / horizon | recorded in README (not executed) |

## Source symbol anchors

| Anchor | File | Present | Exported | Live caller (representative) |
|---|---|---|---|---|
| `catalog/water.ts#loadWaterCatalog` | yes | yes | yes | catalog bootstrap |
| `catalog/water.ts#waterSourceReliableFlowLpm` | yes | yes | yes | `waterSourceDailyCapacityLpm`, `water.ts` tools |
| `catalog/water.ts#waterSourceDroughtAvailability` | yes | yes | yes | `selectWaterSource`, `fieldDecisionProjection`, `wellCapacityMm` via `droughtAvailabilityForSource` |
| `catalog/water.ts#waterSourceCostCents` | yes | yes | yes | `selectWaterSource`, `fieldDecisionProjection` |
| `catalog/water.ts#waterSourceDailyCapacityLpm` | yes | yes | yes | `buy_water_right`, `fieldDecisionProjection` |
| `catalog/water.ts#selectWaterSource` | yes | yes | yes | `get_water_status`, `fieldDecisionProjection` |
| `engine/water-rights.ts#acquireWaterRight` | yes | yes | yes | `buy_water_right` |
| `engine/water-rights.ts#wellCapacityMm` | yes | yes | yes | `checkIrrigationFeasibility`, `applyIrrigateCompletion`, `get_water_status`, `fieldDecisionProjection` |
| `engine/water-rights.ts#checkIrrigationFeasibility` | yes | yes | yes | `assertIrrigationOrderGates`, `fieldDecisionProjection` |
| `engine/water-rights.ts#irrigationVolumeLitres` | yes | yes | yes | `irrigationEnergyKwh`, `applyIrrigateCompletion` |
| `engine/water-rights.ts#irrigationEnergyCostCents` | yes | yes | yes | `applyIrrigateCompletion`, `get_water_status` |
| `engine/water-rights.ts#irrigationStageWeight` | yes | yes | yes | `irrigationWindowAdvice`, `applyIrrigateCompletion` |
| `engine/water-rights.ts#irrigationWindowAdvice` | yes | yes | yes | `fieldWaterBudgetView`, `get_water_status`, `fieldDecisionProjection` |
| `engine/water-rights.ts#frostPlantingGate` | yes | yes | yes | planting tool gate |
| `engine/water-rights.ts#frostProtectionOutcome` | yes | yes | yes | `advanceWaterOpsNight` |
| `engine/water-rights.ts#winterisationStatus` | yes | yes | yes | water tools, alerts, `get_winterisation_status` |
| `engine/water-rights.ts#burstPipeOutcome` | yes | yes | yes | `agronomy-field-weather.ts`, `repair_burst_pipe` |
| `engine/water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS` | yes | yes | yes | alerts, `get_winterisation_status`, `repair_burst_pipe` |
| `engine/water-rights.ts#fieldWaterSetbackCheck` | yes | yes | yes | `applyIrrigateCompletion`, `assertIrrigationOrderGates` |
| `engine/water-rights.ts#fieldWaterBudgetView` | yes | yes | yes | `tools/registry/observability.ts` (`get_field_status`) |
| `engine/water-rights.ts#fieldSetbackDistancesFromFeatures` | yes | yes | yes | `set_field_setbacks` |
| `engine/water-rights.ts#withFieldSetbacks` | yes | yes | yes | `set_field_setbacks` |
| `engine/water-rights.ts#frostGuardActiveOn` | yes | yes | yes | `advanceWaterOpsNight`, `water-operations` status, `observe-views` |
| `engine/water-rights.ts#applyWinteriseCompletion` | yes | yes | yes | `crop-completion.ts`, `registry-work-orders.ts` |
| `engine/variable-irrigation.ts#setVariableIrrigation` | yes | yes | yes | `set_variable_irrigation`, imagery prescription |
| `engine/variable-irrigation.ts#variableIrrigationFactor` | yes | yes | yes | `applyIrrigateCompletion` |
| `engine/sensor-irrigation.ts#sensorIrrigationAdvice` | yes | yes | yes | `schedule_irrigation`, `observe-views` |
| `engine/water-operations.ts#advanceWaterOpsNight` | yes | yes | yes | `agronomy.ts`, `labor-system.ts` |
| `engine/water-operations.ts#setDrainageOutlet` | yes | yes | yes | `manage_water_ops` |
| `engine/water-operations.ts#frostHarvestGateForField` | yes | yes | yes | harvest gate |
| `engine/tile-drainage.ts#tileDrainageForSoilWater` | yes | yes | yes | `agronomy-field-weather.ts` |
| `engine/tile-drainage.ts#drainedWaterloggingFactor` | yes | yes | yes | `agronomy.ts`, spatial health |
| `engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | yes | yes | yes | feasibility/observability/soil |
| `engine/tile-drainage.ts#setOutletBlocked` | yes | yes | yes | `manage_water_ops` block/unblock |
| `engine/agronomy-field-weather.ts#blowoutProbabilityForField` | yes | yes | yes | tile blast roll |
| `engine/community.ts#waterSetbackGate` | yes | yes | yes | community tool |
| `engine/tick.ts#runTick` | yes | yes | yes | runner |
| `engine/observe.ts#buildObservation` | yes | yes | yes | agent harness |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | many |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | tick boundary |
| `tools/registry/water.ts#waterToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |

## Source files cited

All present: `catalog/water.ts`, `engine/agronomy-field-weather.ts`,
`engine/calibrated-weather.ts`, `engine/community.ts`, `engine/events.ts`,
`engine/ledger.ts`, `engine/observe.ts`, `engine/sensor-irrigation.ts`, `engine/soil.ts`,
`engine/state/invariants.ts`, `engine/tick.ts`, `engine/tile-drainage.ts`,
`engine/variable-irrigation.ts`, `engine/water-operations.ts`,
`engine/water-rights.ts`, `tools/registry/water.ts`.

## lat.md references

`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `land-water.md`,
`catalog-domains.md`, `weather.md`, `crops.md`, `information-programs.md`, `scoring.md`,
`finance-night.md` — all resolved. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Verification of the live tool surface

- One registration each for `get_water_status`, `buy_water_right`, `test_well`,
  `set_field_setbacks`, `manage_water_ops`, `irrigate_field`, `winterise_irrigation`,
  `inspect_pivot`, `get_winterisation_status`, `repair_burst_pipe`,
  `set_variable_irrigation`, `schedule_irrigation`, `schedule_fertigation`.
- Phase locks: reads `*`; mutations `M/A/E`; `inspect_pivot` `*`.
- `availableToolsForState` admits the water tools unconditionally (no `prerequisite`, no
  `available` predicate), so opening-state reachability is not blocked.
- `REQUIRED_TOOL_ARGS` requires field/source for `buy_water_right`, field/mm for
  `irrigate_field`, field+source for `buy_water_right`.
- No provider-visible placeholder/shadow water entries.

## Verification gaps (runtime, not re-probed)

1. A fixed-seed 365-day run through `invokeTool` was not executed (probe optional;
   no authorisation given), so runtime success of the full loop is not claimed.
2. The 0-based expiry boundary (WRA-04) and the `usedMl` carry were confirmed by source
   reading; they still need a fixed-seed replay to confirm the season-to-season
   behaviour.
3. Economics (yield gain vs purchase/energy/frost/winterisation/burst cost) are not
   established: only the source formulas were verified.

## Method notes

- Every conclusion was re-derived from current source; prior reports only supplied
  finding IDs. The pre-existing e2e spec was consulted as a historical artifact for
  WRA-01/02/03 only.
- No `bun test`, no full check chain and no live model provider was run. No source,
  tests, catalogs, config or `lat.md/` were modified.


---

## Post-implementation verification (2027-01-02)

Commands run against the fixed tree (targeted only; no full suite or golden regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/water-right-acquisition.test.ts` | 11 pass, 0 fail (WRA-01..07 regression coverage) |
| `bun test tests/unit/water-fixes-tariff-observation.test.ts` | 9 pass, 0 fail (WF-08 updated to the new drought refusal contract) |
| `bun test tests/unit/water-fixes-drought-acquisition.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/entity-readiness/water-domestic-well.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/entity-readiness/water-river-surface-right.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/entity-readiness/water-pivot-irrigation-field-seam.test.ts` | 20 pass, 0 fail |
| `bunx biome check tests/unit/entity-readiness/water-right-acquisition.test.ts` | clean (0 errors, 0 warnings) |
| `bun test tests/unit/agent-readiness-v6-irrigation-water-rights-farmer.test.ts` | 14 pass, 1 fail (`IRR-01` → `paused_operator`, shared-tree operator scheduling, unrelated and reproducing identically on re-run) |

No `lat.md` changes were made (`lat check` not needed). No golden/reference artifacts
were regenerated; the water-right expiry boundary and `SOURCE_UNAVAILABLE_DROUGHT`
refusal are covered by the new regression test instead.

### Remaining runtime gaps

- The fixed-seed 365-day economic probe is still not run (out of scope for this pass);
  economics remain unestablished by runtime, as in the original audit.
