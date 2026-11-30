# Verification — Aquaculture / fish-pond farmer (re-run)

**Re-run metadata:** 2026-11-28, current source `b170effb` (21:23 UTC). Re-verified after commits `d65e9624`, `b22a8a34`, `54238115`, `9fe6429a`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/livestock-systems.md`, `lat.md/land-water.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog.md`, `lat.md/catalog-domains.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/scheduler.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (build 417, stock 491, harvest 524, status 637, care 672, night 701, sell 600) — exactly one registration each.
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY:579` / `#availableToolsForState:715` / `#exportToolSchemas:807`; `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; `runner/dispatcher.ts#invokeTool:901`.
- `src/farmbench/engine/animal-enterprises.ts#buildFishPond:627` / `#stockFishPond` / `#careForFishPond` / `#fishPondStatus:309-328` / `#FISH_GROWTH_DAYS:48` / `#advanceAquacultureNight` / `#createFishHarvestWorkOrder` / `#harvestFishPond:773-902` / `#sellFish:976-1069` / `#fishGrade` / `#pondWaterDeliveredL`.
- `src/farmbench/engine/systems.ts#createStandardSystems`; `tick.ts#runTick`; `dispatcher.ts#createSession`; `scheduler/work-orders.ts#createWorkOrder`; `scheduler/index.ts#runScheduler`; `tools/registry/scheduler.ts#schedulerToolEntries`.
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; `ledger.ts#postLedgerEntry`; `market-sale-paths.ts#settledLotPriceCents`; `active-domains.ts#activeDomains` / `#domainCapabilityMap`; `state/types.ts#ExtendedSystemsState`; `state/invariants-extra.ts#assertExpansionState:222`; `state/invariants.ts#assertStateInvariants`.
- `src/farmbench/engine/observe.ts#buildObservation`; `observe-views.ts#buildObservationTail`; `scoring.ts#scoreFarmRun` / `#computeDetailedNav`; `state/nav.ts#detailedNavSync`.
- `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`; `catalog/data/products/livestock.json`; `catalog/data/products/manifest.json`; `animal-enterprises.ts#fishProvisionalPrice` / `#FISH_CENTS_PER_LB`.

## Method

Traced registry → schemas → availability → validation/normalization → dispatcher → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants by direct reads and symbol searches in current source. Checked success and rejection paths, duplicate registrations, caller-controlled economics, integer quantities, id uniqueness, phase/horizon boundaries and preview-only night behavior. Callers of `advanceAquacultureNight`, `fishProvisionalPrice`, `sellFish` and `harvestFishPond` were searched.

## Evidence classes used

- **source-verified** for current traces and finding status.
- **committed-artifact** for `lat.md/` docs and root docs.
- **historical** for prior-audit leads.
- **runtime-probed**: none (no dispatcher probe, test, check chain, script or live provider).

## Re-status of prior findings

- **F14-04 — STILL OPEN:** `sell_fish` handler (`crop-animal-expansion.ts:605-630`) ignores `lotId` for selection.
- **F14-07 — STILL OPEN:** `harvestFishPond:815` gates on `growthDays <= 0`.
- **F14-01/02/03/05/06 — FIXED (re-verified):** owned-field gate, work-order codes, queued activation, catalog provisional price, preview-only night tool.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and profitability **not runtime-probed**.
- No tests/check chain/live provider (per prompt guardrails).

## Caveat

Source snapshot at `b170effb`. Other agents may edit source in parallel. A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/animal-enterprises.ts#sellFish`, `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`; changed files `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
