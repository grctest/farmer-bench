# Verification — Integrated two-enterprise farmer

## Documents read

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
- `README.md`
- `CHANGELOG.md`
- `lat.md/crops.md`
- `lat.md/crop-operations.md`
- `lat.md/livestock.md`
- `lat.md/livestock-systems.md`
- `lat.md/environmental-systems.md`
- `lat.md/state-model.md`
- `lat.md/state-seams.md`
- `lat.md/simulation.md`
- `lat.md/scheduler.md`

## Source modules read or symbol-inspected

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
- `src/farmbench/engine/active-domains.ts#activeDomains`
- `src/farmbench/engine/state/types.ts#FarmState`
- `src/farmbench/engine/forage.ts#FORAGE_CROPS`
- `src/farmbench/engine/forage.ts#setForageBudget`
- `src/farmbench/engine/forage.ts#forageCoverDays`
- `src/farmbench/engine/livestock-ration.ts#evaluateRation`
- `src/farmbench/engine/bees.ts#pollinationFactor`
- `src/farmbench/engine/bees.ts#effectiveHives`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/manure-application.ts#calculateManureNutrients`
- `src/farmbench/engine/soil.ts#applyNutrients`
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
- `src/farmbench/engine/markets.ts#sellSpotLot`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants using direct source reads and targeted symbol searches. A helper, constant, state field or notice without a live caller is recorded as advisory, not as a working loop.

## Evidence classes used

- **source-verified** for all registry/handler/engine/Night/observation/settlement/invariant traces.
- **committed-artifact** for `lat.md/` docs, root `README.md` and `CHANGELOG.md`.
- **No runtime-probed evidence.** No dispatcher probe, test, check chain, script, CLI command or live provider was run; no claim of a probe is made.

## Re-status of prior audit findings

- **F19-01 — FIXED:** `crop-completion.ts:2127-2171` computes `harvestPollination` from `effectiveHives` plus rented hives at harvest and multiplies it into `settledValueFactor`; placement is no longer only a flowering-stage effect.
- **F19-02 — STILL OPEN:** `forage.ts#setForageBudget` records a budget and `forageCoverDays` is read by alerts and observations (`forage.ts:1189-1201`, `observe-views.ts:2230`), but the feed action does not enforce the budget.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.
- Findings remain source-verified only and must be confirmed by an authorized fixed-seed probe before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog or `lat.md/` file was modified during this audit. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
