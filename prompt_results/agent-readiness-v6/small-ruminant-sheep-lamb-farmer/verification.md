# Verification — Small-ruminant sheep/lamb farmer

Re-run 2026-11-28; current source commit `b170effbbb0f7473ba89e2949e8633039fece41e` (2026-11-28 21:23 UTC), re-verified after commits `2d7e676d`, `54238115`, `9fe6429a`, `d2ebf4c0`, `b170effb`. Prior v6 deliverables were written at `b22a8a34`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/simulation.md`, `lat.md/scheduler.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/community-welfare.md`, `lat.md/environmental-systems.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`, root `README.md`, root `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry.ts#TOOL_REGISTRY/#availableToolsForState/#providerVisibleTools/#exportToolSchemas`; `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/tool-validation.ts#validateToolArgs`; `runner/dispatcher.ts#invokeTool`; `engine/active-domains.ts#activeDomains`; `engine/systems.ts#createStandardSystems`; `engine/tick.ts#runTick`; `engine/observe.ts#buildObservation`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/species-husbandry.ts#SPECIES_CHORES/#registerSpeciesDetail/#performSpeciesChore/#speciesChoreAlerts/#advanceSpeciesChoresNight`; `engine/routine-husbandry.ts#routineOperatorSkill/#applyRoutineProcedure/#ROUTINE_PROCEDURES`; `engine/herd-work.ts#runHoofTrimSession/#runWeighSession/#runDrenchDecision/#advanceHerdWorkNight`; `engine/animal-enterprises.ts#shearWool:232-276/#livestockProductLotAmounts`; `engine/livestock-husbandry.ts#shearReliefActive:1616/#shearingYield`; `engine/care.ts#recordCareTask:368/416`; `engine/labor-system.ts#runNightDomainPasses:701`; `engine/grazing.ts#checkRotation/#grazePaddock/#PADDOCK_REST_DAYS_REQUIRED/#RESIDUAL_MIN_CM`; `engine/housing-grazing.ts#stockingDensityAuHa/#overstockingMortalityUplift`; `engine/housing.ts#checkHousingCapacity`; `engine/predation.ts#advancePredationNight`; `engine/livestock-sale-gate.ts#livestockSaleGate`; `engine/state/invariants-livestock.ts#assertLivestock/#assertPredationState`; `engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES`; `engine/livestock-reserves.ts#dailyMortality`; `tools/registry/species-husbandry.ts`; `tools/registry/animal-care.ts:496,542-569,731-738`; `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:489`; `tools/livestock/registry-livestock.ts:311,#resolveProductUnitDraw:334`; `tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`; `tools/registry/markets.ts#marketsToolEntries`.

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants using direct source reads and symbol searches. Helpers without live callers were not counted as implemented loops. Every prior finding's exact symbol was re-opened; the diff since `b22a8a34` was checked for relevance (only `labor-system.ts`, `livestock-sale-gate.ts`, `registry-livestock-sales.ts` changed among the sheep core files; none resolved F12-02/F12-03 or regressed F12-01).

## Evidence classes used

- **source-verified** for all registry/handler/engine/Night/observation/settlement/invariant traces and all current finding statuses.
- **committed-artifact** for `lat.md/`, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI or live provider was run.

## Re-status of prior audit findings

- **F12-01 — FIXED:** `labor-system.ts:701` calls `advanceSpeciesChoresNight`; still fixed in current source.
- **F12-02 — STILL OPEN:** `shearWool` writes only `woolLastShearYearIndex`; `care.lastShear*` is written only by `recordCareTask` on the `husbandry_task shear` path.
- **F12-03 — STILL OPEN:** `husbandry_task shear` credits `productUnits` only; no inventory lot or enabling tool.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and profitability are not runtime-probed.
- Both findings require an authorized fixed-seed probe before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified during this audit. A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`; changed files `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/livestock-sale-gate.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
