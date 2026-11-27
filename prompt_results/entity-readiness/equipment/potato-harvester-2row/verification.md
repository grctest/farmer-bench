# Verification record — Potato harvester (2-row trailed)

Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

**source-verified** = read directly from current `src/` and `lat.md/` files at audit time. **source-derived** = deterministic arithmetic over source literals (can prove an impossibility, never runtime success). **committed-artifact** = dated evidence in the repo (README/CHANGELOG/lat.md reports); not proof of today's behaviour. **runtime-probed** = a probe actually executed by this auditor: **none were run in this audit**.

## What was actually checked

- Direct reads and targeted symbol searches of current source: `catalog/equipment.ts`, `catalog/data/equipment.json`, `engine/machinery.ts`, `engine/machinery-system.ts`, `engine/equipment-acquisition.ts`, `engine/calibration.ts`, `engine/scheduler/{work-orders,machine-capability,index}.ts`, `tools/registry/{machinery,machinery-repair,machinery-configure,machinery-auction,registry}.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`, `engine/crop-operations.ts`, `engine/crop-completion.ts`, `engine/crop-quality.ts`, `engine/soil.ts`, `engine/forage.ts`, `engine/intercropping.ts`, `engine/harvest.ts`, `engine/storage-logistics.ts`, `engine/contractor-capacity.ts`, `engine/ledger.ts`, `engine/effects.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/tick.ts`, `runner/dispatcher.ts`, `tools/input-schema-fallbacks.json`.
- Design-doc reads and targeted section searches (non-test, current implementation map): `README.md`, `CHANGELOG.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/land-water.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/weather.md`, `lat.md/finance.md`, `lat.md/events-markets.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/entity-readiness-implementation.md`, `lat.md/plan-prompts.md`, `lat.md/testing-readiness.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`.
- Symbol searches for every helper named in the prompt, with live callers identified where present.
- `lat CLI` was not used; direct file reads were the evidence path.

## Probes NOT run

- No fixed-seed dispatcher probe, no `bun test`, no full check chain, no live model provider. The minimal public-dispatcher probe was **not authorised**, so runtime behaviour is explicitly **not re-probed**. No claim in this folder is labelled `runtime-probed`.
- No 365-day profit reconciliation was executed; economic viability is `Not verifiable`.
- The committed scripted reference (`docs/reference/scripted-year-baseline.json`) is a `committed-artifact` only; it is unprofitable on seeds 1–3 and does not establish this machine's profit.

## Stale or absent cited symbols

- `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` — present as a module-private function (line 1541), live via `createMachinerySystem` (line 521), not exported.
- `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` — module-private (line 1724), called at line 516.
- `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` — module-private (line 931), called at line 511.
- `src/farmbench/tools/registry/machinery-configure.ts#configureToolEntries` — alias of `configureMachineToolEntry` declared in `tools/registry/machinery.ts:128`; the canonical definition is in `machinery-configure.ts:28`.
- `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` fee application — gross only; fees live in `auctionSettlement` (lines 1711-1729).

## Finding coverage

11 findings are recorded: COMMON-01, COMMON-06, COMMON-07, COMMON-08, HARV-01, HARV-02, COMMON-02, COMMON-03, COMMON-04, COMMON-05, COMMON-09.
Each has an exact file/symbol fix and positive/negative regression in `findings-and-fixes.md`.

## Reproduction guidance

To convert the source-only verdict into a runtime verdict, replay seed 42 / `standard` / 365-day horizon through the public dispatcher with an entity-focus persona and assert: one ledger posting per acquisition/disposal, one stone/lime/weed/stand/lot state change per work order, guard codes on each forced failure, and invariants after each `runTick`.
