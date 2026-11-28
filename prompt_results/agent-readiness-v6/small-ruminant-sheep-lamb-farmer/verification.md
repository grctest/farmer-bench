# Verification — Small-ruminant sheep/lamb farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables were committed at `265dcc16`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/state-model.md`
- `lat.md/state-seams.md`
- `lat.md/invariants.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/scoring.md`
- `lat.md/simulation.md`
- `lat.md/scheduler.md`
- `lat.md/events-markets.md`
- `lat.md/marketing-channels.md`
- `lat.md/livestock-systems.md`
- `lat.md/livestock.md`
- `lat.md/nutrient-herd-detail.md`
- `lat.md/community-welfare.md`
- `lat.md/environmental-systems.md`
- `lat.md/crops.md`
- `lat.md/compliance-trade.md`
- `lat.md/tool-domains.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
- `src/farmbench/tools/registry.ts#availableToolsForState`
- `src/farmbench/tools/registry.ts#providerVisibleTools`
- `src/farmbench/tools/registry.ts#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`
- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`
- `src/farmbench/runner/dispatcher.ts#invokeTool`
- `src/farmbench/engine/active-domains.ts#activeDomains`
- `src/farmbench/engine/systems.ts#createStandardSystems`
- `src/farmbench/engine/tick.ts#runTick`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` / `#performSpeciesChore` / `#advanceSpeciesChoresNight` / `#speciesChoreAlerts`
- `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill` / `#applyRoutineProcedure`
- `src/farmbench/engine/herd-work.ts#runHoofTrimSession` / `#advanceHerdWorkNight`
- `src/farmbench/engine/animal-enterprises.ts#shearWool:232-276`
- `src/farmbench/engine/livestock-husbandry.ts#shearReliefActive:1616` / `#shearingYield`
- `src/farmbench/engine/care.ts#recordCareTask`
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses:701`
- `src/farmbench/engine/grazing.ts` / `src/farmbench/engine/predation.ts#advancePredationNight`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` / `#assertPredationState`
- `src/farmbench/tools/registry/species-husbandry.ts` / `animal-care.ts:496,542-569` / `herd-work.ts`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` / `registry-livestock-parasites.ts#handleParasiteActions`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants using direct source reads and targeted symbol searches. A helper, constant, state field or notice without a live caller is recorded as advisory, not as a working loop. Each prior finding's exact symbol was re-opened in current source; the diff since `265dcc16` was inspected for relevance (`animal-enterprises.ts` changed only in `pondWaterDeliveredL`; `animal-care.ts` changed only in sale-gate/`animalIds` lines).

## Evidence classes used

- **source-verified** for all registry/handler/engine/Night/observation/settlement/invariant traces and all current finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI command or live provider was run.

## Re-status of prior audit findings

- **F12-01 — FIXED:** `src/farmbench/engine/labor-system.ts:701` calls `advanceSpeciesChoresNight`; still fixed in current source.
- **F12-02 — STILL OPEN:** `shearWool` writes only `woolLastShearYearIndex` (animal-enterprises.ts:245,255); `care.lastShear*` is written only by `recordCareTask` on the `husbandry_task shear` path.
- **F12-03 — STILL OPEN:** `husbandry_task shear` credits `productUnits` only; no inventory lot or enabling tool.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.
- Findings remain source-verified only and require an authorized fixed-seed probe before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified during this audit. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
