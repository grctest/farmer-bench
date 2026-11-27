# Verification — Small-ruminant sheep/lamb farmer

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
- `lat.md/livestock-systems.md`
- `lat.md/livestock.md`
- `lat.md/nutrient-herd-detail.md`
- `lat.md/community-welfare.md`
- `lat.md/environmental-systems.md`
- `lat.md/crops.md`
- `lat.md/compliance-trade.md`
- `lat.md/tool-domains.md`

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
- `src/farmbench/engine/species-husbandry.ts`
- `src/farmbench/engine/routine-husbandry.ts`
- `src/farmbench/engine/herd-work.ts`
- `src/farmbench/engine/animal-enterprises.ts#shearWool`
- `src/farmbench/engine/livestock-husbandry.ts#shearReliefActive`
- `src/farmbench/engine/care.ts#recordCareTask`
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses`
- `src/farmbench/engine/grazing.ts`
- `src/farmbench/engine/predation.ts`
- `src/farmbench/engine/livestock-sale-gate.ts`
- `src/farmbench/engine/state/invariants-livestock.ts`
- `src/farmbench/tools/registry/species-husbandry.ts`
- `src/farmbench/tools/registry/animal-care.ts`
- `src/farmbench/tools/registry/herd-work.ts`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts`
- `src/farmbench/tools/livestock/registry-livestock-parasites.ts`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants using direct source reads and targeted symbol searches. A helper, constant, state field or notice without a live caller is recorded as advisory, not as a working loop.

## Evidence classes used

- **source-verified** for all registry/handler/engine/Night/observation/settlement/invariant traces.
- **committed-artifact** for `lat.md/` docs, root `README.md` and `CHANGELOG.md`.
- **No runtime-probed evidence.** No dispatcher probe, test, check chain, script, CLI command or live provider was run; no claim of a probe is made.

## Re-status of prior audit findings

- **F12-01 — FIXED:** `src/farmbench/engine/labor-system.ts#runNightDomainPasses` imports and calls `advanceSpeciesChoresNight` at line 701; missed-chore notices and litter/brooder decay now have a live night caller.
- **F12-02 — STILL OPEN:** `src/farmbench/engine/animal-enterprises.ts#shearWool` (lines 245, 255) still writes only `woolLastShearYearIndex`; `care.lastShear*` is written only by `recordCareTask` on the `husbandry_task shear` path.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.
- Findings remain source-verified only and must be confirmed by an authorized fixed-seed probe before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog or `lat.md/` file was modified during this audit. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
