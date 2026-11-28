# Verification — Perennial orchard/vineyard farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables were committed at `265dcc16`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/crops.md`
- `lat.md/crop-operations.md`
- `lat.md/land-water.md`
- `lat.md/enterprise-economics.md`
- `lat.md/marketing-channels.md`
- `lat.md/events-markets.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/scoring.md`
- `lat.md/state-model.md`
- `lat.md/state-seams.md`
- `lat.md/invariants.md`
- `lat.md/scheduler.md`
- `lat.md/simulation.md`
- `lat.md/season-workflows.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (eight public tools; `record_block_yield` validation at 387-397)
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`
- `src/farmbench/runner/dispatcher.ts#invokeTool`
- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:36-100` / `#TRAINING_SYSTEM_FACTORS` / `#establishBlock` / `#perennialBlockValueCents` / `#pruneBlock` / `#thinFruit` / `#perennialBlockAlerts` / `#recordBlockYield:454` / `#harvestBlock:477` / `#perennialBlockFactor:729` / `#sellPerennialFruitLot` / `#removeBlock`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/lender.ts#lienSaleGuard`
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
- `src/farmbench/engine/state/field-state.ts#PerennialBlockState`
- `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`
- `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents`
- `src/farmbench/engine/scoring.ts#scoreFarmRun` / `#computeDetailedNav`
- `src/farmbench/engine/state/nav.ts#detailedNavSync`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Every prior finding's exact symbol was re-opened; the registry diff in `d65e9624` was identified as yieldScore validation.

## Evidence classes used

- **source-verified** for all current traces and finding statuses, including the bearing-age arithmetic.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI command or live provider was run.

## Re-status of prior audit findings

- **F17-01 — STILL OPEN:** bearing ages 4/3/3/5 (`perennial-blocks.ts:44-113`) exceed the one-year horizon; `harvestBlock:477` enforces the gate.
- **F17-02 — FIXED:** advisory yield history gates the biennial mean.
- **NEW FIXED:** `record_block_yield` yieldScore validation (`registry/perennial-blocks.ts:387-397`, `d65e9624`).

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run. Bearing-age impossibility is source-derived arithmetic; it cannot prove dispatcher success or failure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is profitable on a fixed seed.
