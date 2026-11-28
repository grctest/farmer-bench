# Verification record — Water-right acquisition (`WR-<fieldId>` / `WELL-<fieldId>`) audit (2026-11-28)

## Authorization and boundaries

- Worked only inside `/workspace/farmer-bench`; wrote only to the 8 `prompt_results/entity-readiness/<family>/<entity>/` folders named by the assigned batch.
- No changes to `src/`, `tests/`, catalogs, configuration, `lat.md/`, golden/reference artifacts or sibling audit folders.
- No `bun test`, full check chain, public-dispatcher probe or live model provider (the audit contract forbids them without operator authorization).
- Prior reports and sibling packs were not used to establish current status; they are `historical` only.

## Documents read (intent and implementation map only)

- Focused direct reads of non-test `lat.md/` docs (excluding `lat.md/tests/**` and `lat.md/.cache/**`): `land-water.md`, `plan-prompts.md`, `entity-readiness-implementation.md`, `precision-agronomy.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `navigation.md`, `catalog-domains.md`, `weather.md`, `crops.md`, `information-programs.md`, `scoring.md`, `finance-night.md`; plus `README.md` and `CHANGELOG.md` at root for dated status.
- `plans/` and `deferred/` were not used to establish current status. This is a focused coverage record, not a claim that every `lat.md` file was read end to end.

## Source-first procedure

Findings were derived by direct reads of current source before consulting any prior audit pack. `lat locate` / direct reads were used rather than semantic search. Every cited symbol and tool name was checked with a caller sweep; a gap was kept only if current source still shows it. A previously reported gap whose mechanism is now live is listed under **Now-fixed items**, not counted as an open finding.

Trace chain exercised for every stage:

`TOOL_REGISTRY (`tools/registry.ts`) → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys (`tools/registry-types.ts`, alias groups in `tools/registry.ts`) → invokeTool → handler (`tools/registry/water.ts`, `field-work.ts`, `field-work-irrigation-gates.ts`, `water-operations.ts`, `infrastructure.ts`, `crop-animal-expansion.ts`) → engine mutation (`engine/water-rights.ts`, `water-operations.ts`, `tile-drainage.ts`, `variable-irrigation.ts`, `sensor-irrigation.ts`) → Night (`engine/labor-system.ts#advanceWaterOpsNight` call, `engine/automation.ts`, `engine/agronomy-field-weather.ts`, `engine/crop-completion.ts`) → observation (`engine/observe.ts#buildObservation`, `engine/observe-views.ts`, `tools/registry/observability.ts`) → settlement (`engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#waterRightCapitalCents`) → invariants (`engine/tick.ts#runTick`, `engine/state/invariants.ts`, `invariants-sensing-marketing-water.ts`)`

Caller sweeps performed (definition vs live call site):

`selectWaterSource, waterSourceById, waterSourceDailyCapacityLpm, waterSourceDroughtAvailability, waterSourceCostCents, droughtSeverityForState, acquireWaterRight, permitId, wellId, wellCapacityMm, checkIrrigationFeasibility, parcelSupportsIrrigation, irrigationVolumeLitres, irrigationEnergyKwh, irrigationEnergyCostCents, irrigationStageWeight, irrigationWindowAdvice, pivotUniformityFactor, walkPivotInspection, sensorIrrigationAdvice, setVariableIrrigation, settleVariableIrrigation, variableIrrigationFactor, fieldWaterBudgetView, frostGuardActiveOn, applyWinteriseCompletion, winterisationStatus, frostPlantingGate, frostProtectionOutcome, armFrostProtection, advanceWaterOpsNight, burstPipeOutcome, burstActive, pipeBurstIrrigationGate, applyBurstToField, clearBurstFromField, repair_burst_pipe, fieldWaterSetbackCheck, distanceToWellM/WaterM/HouseM, tileDrainageForSoilWater, drainedWaterloggingFactor, drainageTrafficabilityGain, effectiveDrainageCoefficientMmPerDay, tileReopensField, drainageNightEffects, decayTileCondition, tileAnnualMaintenanceCents, waterwayAnnualMaintenanceCents, setDrainageOutlet, setOutletBlocked, applyTileBlowout, stormTileBlowoutProbability, tileBlowoutRepairCostCents, repairTileBlowout, installTile, verifyIrrigateCompletion, applyIrrigateCompletion, servicePivot, waterStressFactor, waterStress, lodgingLossFactor`

## Stage gate summary

| # | Stage | Gate bottom line |
|---:|---|---|
| 1 | Identity and acquisition | PASS with an acres-pricing partial |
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

- `source-verified`: every file/symbol cited in the stage docs and findings was read directly on 2026-11-28; helper callers were checked by grep. Exact line numbers are given only where re-read this pass.
- `committed-artifact`: the whole-farm scripted reference in root `README.md` and `CHANGELOG.md` is dated evidence only, not a per-entity margin.
- `runtime-probed`: none. No runtime success is claimed anywhere in this pack.
- `historical`: prior-report claims were used only to preserve finding-ID traceability and to locate suggested probes.

## Fixed persona recorded but not executed

- **Seed:** 3 (the only profitable published `committed-artifact` seed); **not re-probed**.
- **Ruleset:** `standard` (root `README.md`). **Opening scenario:** canonical standard farm.
- **Horizon:** 365 days across the four phase clocks (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `engine/clock.ts`).
- **Posture:** source-first, read-only. No `bun test`, no full `bun run check` chain, no public-dispatcher probe, no live model provider. Runtime behavior is explicitly **not re-probed**.

## Post-task checklist status

- Read-only audit: no `lat.md/` file or `@lat:` code comment was added or changed, so the knowledge-graph update step does not apply.
- `lat check`: not run as a documentation gate for this read-only audit; the graph was not modified.

## Items requiring authorization

1. One fixed-seed (seed 3) 365-day public-dispatcher run per entity, before and after the proposed fixes, recording NAV/cash/energy/right/hazard or weed-state deltas.
2. A second-season replay to confirm expiry, drought state, burst/tile history or weed/resistance state persist across the year boundary.
3. Runtime confirmation of the top findings on a cloned run, never against production state.
