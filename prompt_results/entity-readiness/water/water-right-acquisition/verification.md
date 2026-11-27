# Verification record — Water-right acquisition (`WR-<fieldId>` / `WELL-<fieldId>`) audit

## Authorization and boundaries

- Worked only inside `/workspace/farmer-bench`; wrote only to the 8 `prompt_results/entity-readiness/<family>/<entity>/` folders named in the Deliverables sections.
- No changes to `src/`, `tests/`, catalogs, config, `lat.md/`, golden/reference artifacts or sibling audit folders.
- No `bun test`, full check chain, public-dispatcher probe or live model provider (contract forbids them without operator authorization).
- Sibling entity packs were not used to establish status; prior reports are `historical` only.

## Documents read (intent and implementation map only)

- Focused direct reads of non-test `lat.md/` docs (excluding `lat.md/tests/**` and `lat.md/.cache/**`): `land-water.md`, `plan-prompts.md`, `entity-readiness-implementation.md`, `precision-agronomy.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md` and `tool-plumbing.md`, plus a keyword sweep for water/irrigation/tile/drainage/frost/burst/setback/drought/stage-weight terms across the remaining non-test `lat.md/*.md` (including `catalog-domains.md`, `weather.md`, `crops.md`, `information-programs.md`, `scoring.md`, `finance-night.md`, `tool-domains.md`, `tools.md`, `navigation.md`).
- Root `README.md` and `CHANGELOG.md` (intent and dated status only).
- `plans/` and `deferred/` were not used to establish current status. This is a focused coverage record, not a claim that every lat.md file was read end to end.

## Source-first procedure

Findings were derived by direct reads of current source before consulting any prior audit folder. `lat search` was not required; `lat locate`/direct reads were used as the contract permits. Every cited symbol and tool name was checked with a caller grep; stale or absent symbols are recorded as findings rather than dropped.

Trace chain exercised for every stage:

`TOOL_REGISTRY` (`tools/registry.ts:578`) → `providerVisibleTools` / `exportToolSchemas` (`tools/registry.ts:737,777`) → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` (`tools/registry-types.ts`) → `invokeTool` → handler (`tools/registry/water.ts`, `field-work.ts`, `water-operations.ts`, `infrastructure.ts`, `crop-animal-expansion.ts`) → engine mutation (`engine/water-rights.ts`, `water-operations.ts`, `tile-drainage.ts`, `soil.ts`, `application-constraints.ts`, `agronomy.ts`) → Night (`engine/labor-system.ts:699`, `engine/automation.ts:206-269`, `engine/agronomy-field-weather.ts`, `engine/crop-completion.ts:2665`) → observation (`engine/observe.ts#buildObservation`, `engine/observe-alerts.ts`, `tools/registry/observability.ts`) → settlement (`engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts`) → invariant (`engine/tick.ts#runTick:103` → `engine/state/invariants.ts#assertStateInvariants`).

Caller searches performed:

`selectWaterSource`, `waterSourceById`, `waterSourceDailyCapacityLpm`, `waterSourceDroughtAvailability`, `waterSourceCostCents`, `droughtSeverityForState`, `acquireWaterRight`, `wellCapacityMm`, `checkIrrigationFeasibility`, `parcelSupportsIrrigation`, `irrigationVolumeLitres`, `irrigationEnergyKwh`, `irrigationEnergyCostCents`, `irrigationStageWeight`, `irrigationWindowAdvice`, `pivotUniformityFactor`, `walkPivotInspection`, `sensorIrrigationAdvice`, `setVariableIrrigation`, `settleVariableIrrigation`, `variableIrrigationFactor`, `fieldWaterBudgetView`, `frostGuardActiveOn`, `applyWinteriseCompletion`, `winterisationStatus`, `frostPlantingGate`, `frostProtectionEligibility`, `frostProtectionOutcome`, `armFrostProtection`, `advanceWaterOpsNight`, `burstPipeOutcome`, `burstActive`, `pipeBurstIrrigationGate`, `applyBurstToField`, `clearBurstFromField`, `repair_burst_pipe`, `fieldWaterSetbackCheck`, `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `effectiveDrainageCoefficientMmPerDay`, `tileReopensField`, `drainageNightEffects`, `decayTileCondition`, `tileAnnualMaintenanceCents`, `waterwayAnnualMaintenanceCents`, `setDrainageOutlet`, `setOutletBlocked`, `applyTileBlowout`, `stormTileBlowoutProbability`, `tileBlowoutRepairCostCents`, `repairTileBlowout`, `installTile`, `verifyIrrigateCompletion`, `applyIrrigateCompletion`, `waterStressFactor`, `lodgingLossFactor`, `waterStress`.

## Stage gate summary

| # | Stage | Gate bottom line |
|---:|---|---|
| 1 | Identity and acquisition | PASS with noted partials |
| 2 | Right acquisition and cost | PASS except for a caller-controlled acres exploit |
| 3 | Feasibility gates | PASS with one inert sub-gate |
| 4 | Source selection under drought | PASS with an observation gap |
| 5 | Volume, energy and stage weights | PASS with economic caveat |
| 6 | Yield effect and uniformity | PASS with advisory duplicates |
| 7 | Frost, winterisation and burst pipe | PASS; no remaining core hazard defect |
| 8 | Setbacks and environmental gates | FAIL on the applicable data-producer gate |
| 9 | Drainage interaction | PASS with a status/settlement slope divergence |
| 10 | Observation and alerts | PASS with two observation gaps |
| 11 | Ledger, NAV and settlement | PASS with one silent no-op |
| 12 | Profit, invariants and repeatability | NOT VERIFIABLE (technical support partly proven) |

## Evidence classes and confidence

- `source-verified`: every file/symbol cited in the stage docs and findings was read directly; helper callers were checked by grep.
- `committed-artifact`: the whole-farm scripted reference in `README.md:3-5` and `CHANGELOG.md:5` is dated evidence only, not a per-entity margin.
- `runtime-probed`: none. No runtime success is claimed anywhere in this pack.
- `historical`: prior-report claims were used only to preserve finding-ID traceability and to locate suggested probes.
- Source arithmetic is used only to prove mechanics and impossibilities (for example the 0.475 river drought cutoff, the 1,440 min/day capacity basis and the 95,000¢/acre tile price), never to assert a successful season.

## Fixed persona recorded but not executed

- **Seed:** 3 (the only profitable published `committed-artifact` seed); **not re-probed**.
- **Ruleset:** `standard` (`README.md:13`). **Opening scenario:** canonical standard farm.
- **Horizon:** 365 days across the four phase clocks (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `engine/clock.ts`).
- **Posture:** source-first, read-only. No `bun test`, no full `bun run check` chain, no dispatcher probe, no live model provider. Runtime behavior is explicitly **not re-probed**.

## Post-task checklist status

- Read-only audit: no `lat.md/` file or `@lat:` code comment was added or changed, so the knowledge-graph update step does not apply.
- `lat check`: invoked as `node_modules/.bin/lat check`; failed with a pre-existing EIO `lstat` error on `lat.md/.cache/parsed/un/c2337e87220feba59d2cfa9ac51ff66fdddbbd93_lat_md_tests_unit-runner_md`. No cache file was read, created or modified by this read-only audit; the failure is a tooling/filesystem condition, not a documentation defect introduced here.

## Items requiring authorization

1. One fixed-seed (seed 3) 365-day public-dispatcher run per entity, before and after the proposed fixes, recording NAV/cash/energy/right/hazard or weed-state deltas.
2. A second-season replay to confirm expiry, drought state, burst history, tile condition or weed/resistance state persist across the year boundary.
3. Runtime confirmation of the top findings on a cloned run, never against production state.
