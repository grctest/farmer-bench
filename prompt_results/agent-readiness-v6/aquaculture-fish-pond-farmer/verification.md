# Verification — Aquaculture/fish-pond farmer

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
- `lat.md/land-water.md`
- `lat.md/enterprise-economics.md`
- `lat.md/catalog.md`
- `lat.md/catalog-domains.md`
- `lat.md/state-model.md`
- `lat.md/state-seams.md`
- `lat.md/validity-evidence.md`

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
- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`
- `src/farmbench/engine/animal-enterprises.ts#buildFishPond`
- `src/farmbench/engine/animal-enterprises.ts#stockFishPond`
- `src/farmbench/engine/animal-enterprises.ts#careForFishPond`
- `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`
- `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder`
- `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`
- `src/farmbench/engine/animal-enterprises.ts#sellFish`
- `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice`
- `src/farmbench/engine/systems.ts#createAquacultureSystem`
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`
- `src/farmbench/engine/active-domains.ts#activeDomains`
- `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`
- `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants using direct source reads and targeted symbol searches. A helper, constant, state field or notice without a live caller is recorded as advisory, not as a working loop.

## Evidence classes used

- **source-verified** for all registry/handler/engine/Night/observation/settlement/invariant traces.
- **committed-artifact** for `lat.md/` docs, root `README.md` and `CHANGELOG.md`.
- **No runtime-probed evidence.** No dispatcher probe, test, check chain, script, CLI command or live provider was run; no claim of a probe is made.

## Re-status of prior audit findings

- **F14-01 — FIXED:** `buildFishPond` now checks `parcel.tenure !== 'owned'` and returns `FIELD_NOT_OWNED` with `enablingTool: 'buy_land'` (animal-enterprises.ts:621-630).
- **F14-02 — FIXED:** `harvestFishPond` now returns `WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE` with registered enabling tools `harvest_fish_pond`/`activate_work_order`; the stale `start_fish_harvest_work_order` string has no occurrence in current source.
- **F14-03 — FIXED:** `harvest_fish_pond` auto-books a `proposed` order and returns `QUEUED` with `activate_work_order`; `harvestFishPond` requires `status === 'active'`, field match, and a hired crew check exists in the handler.
- **F14-05 — FIXED:** `fishProvisionalPrice` resolves `fish-cents-per-lb` from `PROVISIONAL_REGISTER`; both harvest valuation and `get_fish_pond_status` call it.
- **F14-06 — FIXED:** `advance_aquaculture_night` is now `phase '*'`, `readOnly: true`, and returns `previewOnly: true`; growth is advanced by the canonical `aquaculture` tick system.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.
- Findings remain source-verified only and must be confirmed by an authorized fixed-seed probe before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog or `lat.md/` file was modified during this audit. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
