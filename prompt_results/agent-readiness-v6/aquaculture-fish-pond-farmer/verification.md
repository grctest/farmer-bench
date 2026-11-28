# Verification — Aquaculture/fish-pond farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables were committed at `265dcc16`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/livestock-systems.md`
- `lat.md/land-water.md`
- `lat.md/enterprise-economics.md`
- `lat.md/catalog.md`
- `lat.md/catalog-domains.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/scoring.md`
- `lat.md/marketing-channels.md`
- `lat.md/events-markets.md`
- `lat.md/state-model.md`
- `lat.md/state-seams.md`
- `lat.md/invariants.md`
- `lat.md/scheduler.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (seven pond tools; `sell_fish`:600-630; `advance_aquaculture_night`:701-712)
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#availableToolsForState` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`
- `src/farmbench/runner/dispatcher.ts#invokeTool` / `#createSession`
- `src/farmbench/engine/animal-enterprises.ts#buildFishPond:609-692` / `#stockFishPond:695-770` / `#careForFishPond:913-973` / `#fishPondStatus:295-332` / `#advanceAquacultureNight:453-606` / `#createFishHarvestWorkOrder:409-450` / `#harvestFishPond:773-910` / `#sellFish:976-1069` / `#fishGrade` / `#FISH_CENTS_PER_LB` / `#fishProvisionalPrice:73-100`
- `src/farmbench/engine/systems.ts#createStandardSystems` / `#standardSystemNames`
- `src/farmbench/engine/tick.ts#runTick`
- `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`
- `src/farmbench/engine/scheduler/index.ts#runScheduler`
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/active-domains.ts#activeDomains` / `#domainCapabilityMap`
- `src/farmbench/engine/state/types.ts#ExtendedSystemsState`
- `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-views.ts#buildObservationTail`
- `src/farmbench/engine/scoring.ts#scoreFarmRun` / `#computeDetailedNav`
- `src/farmbench/engine/state/nav.ts#detailedNavSync`
- `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`
- `src/farmbench/catalog/data/products/livestock.json` / `manifest.json`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Every prior finding's exact symbol was re-opened; the `animal-enterprises.ts` diff since `265dcc16` was inspected and touches only `pondWaterDeliveredL`.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI command or live provider was run.

## Re-status of prior audit findings

- **F14-01, F14-02, F14-03, F14-05, F14-06 — FIXED (re-verified current).**
- **F14-04 — STILL OPEN:** `sell_fish` ignores `lotId` for lot selection (crop-animal-expansion.ts:605-630).
- **F14-07 — STILL OPEN:** maturity gate is `growthDays <= 0` (harvestFishPond:811).

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
