# Verification and limits — river surface right

## Persona and scope

Seed `7`, ruleset `standard`, base opening farm with an `irrigation_pivot` parcel and `home_yard` farmstead, 365-day horizon. The audit covers only `river_surface_right` and the water state it controls; crop/pivot/tile/power interactions are traced only where a water action depends on them.

## What was checked (source-first)

Read first: all emphasized non-test `lat.md/` docs (`land-water`, `catalog-domains`, `weather`, `crops`, `information-programs`, `scoring`, `finance-night`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`), plus root `README.md`/`CHANGELOG.md`; other `lat.md/` files were scanned for water claims. No `plans/`, `deferred/`, or `lat.md/tests/**` were used to establish current status.

Then traced from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeToolCore` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants, with symbol-level greps for every helper named in the prompt.

Files/symbols read in current source include: `catalog/data/water/water.json`; `catalog/water.ts` (`loadWaterCatalog`, `parseWaterCatalog` + duplicate-id guard, `waterSourceById`, `waterSourceReliableFlowLpm`, `waterSourceDroughtAvailability`, `waterSourceCostCents`, `waterSourceDailyCapacityLpm`, `selectWaterSource`); `catalog/schemas.ts#WaterSourceDefinitionSchema`; `engine/water-rights.ts` (constants, `parcelSupportsIrrigation`, `ensureFieldWater`, `acquireWaterRight`, `wellCapacityMm`, `droughtSeverityForState`, `checkIrrigationFeasibility`, `irrigationVolumeLitres`, `irrigationEnergyKwh`, `irrigationEnergyCostCents`, `irrigationStageWeight`, `irrigationWindowAdvice`, `pivotUniformityFactor`, `walkPivotInspection`, winterisation/burst/frost helpers, `fieldWaterSetbackCheck`, `fieldSetbackDistancesFromFeatures`, `resolveWaterCallerInput`, `applyIrrigateCompletion`, `frostGuardActiveOn`, `fieldWaterBudgetView`, `waterPriorityAdvisory`); `engine/water-operations.ts` (`armFrostProtection`, `advanceWaterOpsNight`, `servicePivot`, `setDrainageBlocked`, `frostHarvestGateForField`); `engine/agronomy-field-weather.ts` (`blowoutProbabilityForField`, `settleFieldWeatherAndSoil`); `engine/agronomy.ts` (burst stamping, `drainedWaterloggingFactor`); `engine/community.ts#waterSetbackGate`; `engine/tile-drainage.ts`; `engine/soil.ts#waterStress`; `engine/yield.ts`; `engine/variable-irrigation.ts`; `engine/sensor-irrigation.ts`; `engine/tick.ts`; `engine/observe.ts` / `observe-alerts.ts` (`fieldDecisionProjection`, `WATER_REJECTION_SENTENCES`); `engine/ledger.ts`; `engine/scoring.ts#waterRightCapitalCents`; `engine/state/invariants*.ts#assertWater`; `tools/registry/water.ts#waterToolEntries`; `tools/registry/water-operations.ts`; `tools/registry/infrastructure.ts#repair_burst_pipe`; `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`; `tools/registry/crop-animal-expansion.ts#schedule_irrigation`; `tools/registry.ts`; `tools/registry-types.ts`; `runner/dispatcher.ts`.

## Not run

- No `bun test`, check chain, CI, or other test command (operator prohibition).
- No model provider or live LLM call.
- No fixed-seed dispatcher probe (no explicit operator authorization): **runtime behavior was not re-probed.** All positive/negative regression scenarios in `findings-and-fixes.md` are proposals, not executed results.
- No source file, test, catalog, config, or `lat.md/` document was modified. Only the 15 report markdown files in `prompt_results/entity-readiness/water/river-surface-right/` were written.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | Every current stage claim and every finding |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prior report in the target folder (lead only), prompt notes RS-01/RS-02, WF-02, RESOLVED-1/2/4, WATER-A..F |

Prior committed artifacts (golden hashes, reference-year JSON) are dated evidence, not proof that today's source behaves identically; none was consulted to establish current behavior.

## Confidence

- High on catalog identity, purchase price/expiry/usage preservation, all feasibility codes, drought cutoff at feasibility and settlement, tariff, hazard/setback/drainage wiring, ledger and NAV.
- High on RS-02 and RS-03 (direct call-site evidence with exact arithmetic).
- Medium on RS-04 (economic arithmetic is source-derived; yield payback cannot be established without a run).
- Low on economic profitability of the entity; a source-only audit cannot claim it.

## Source-derived arithmetic (no runtime claim)

- Design capacity: `420 LPM × 0.75 reliability = 315 LPM`; cutoff `0.35 + (1 − 0.75) × 0.5 = 0.475`.
- At severity `0.30`: surface availability `1 − 0.30/0.475 ≈ 0.368` → `≈116 LPM`; well-curve availability `1 − 0.25×0.30 = 0.925` → `≈291 LPM` (basis of RS-03).
- Purchase (1 yr, 40 acres): `80×2,500 + 420×100 + 40×1,000 = 282,000¢`; NAV residual `40×1,000 = 40,000¢` (basis of RS-04).
- Settled surface energy: `(0.9 / 0.65) × 11 ≈ 15.2¢/ML`; 80 ML ≈ 1,218¢ (excludes labour and any energy-site modifiers).
- Well capacity invariant floor: `water-rights.ts#assertWater` rejects zero/NaN `capacityLpm`, so the drought cut is a transient multiplier, never a zero-capacity well state.
