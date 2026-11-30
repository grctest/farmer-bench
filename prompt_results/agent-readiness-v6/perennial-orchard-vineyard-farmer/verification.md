# Verification — Perennial orchard / vineyard farmer (re-run)

**Re-run metadata:** 2026-11-28, current source `b170effb` (21:23 UTC). Re-verified after `d65e9624`, `b22a8a34`, `54238115`, `9fe6429a`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/season-workflows.md`, root `README.md`, `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` — eight tools: establish 141, prune 241, thin 275, harvest 337, sell 378, record yield 397, remove 437, profiles 461, status 518. `yieldScore` validation 406-415; payback disclosures 461-497.
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY:579` / `#exportToolSchemas:807`; `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; `runner/dispatcher.ts#invokeTool:901`.
- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:36-115` (apple 44, grape 60, peach 76, cherry 92, strawberry 113) / `#TRAINING_SYSTEM_FACTORS` / `#establishBlock:189` / `#perennialBlockValueCents` / `#pruneBlock` / `#thinFruit` / `#perennialBlockAlerts` / `#recordBlockYield:425-454` / `#harvestBlock:463-477` / `#perennialBlockFactor:720-729` / `#sellPerennialFruitLot` / `#removeBlock`.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`; `lender.ts#lienSaleGuard`; `storage-logistics.ts#consumeInventoryQuantity`; `state/field-state.ts#PerennialBlockState`; `state/invariants-extra.ts#assertExpansionState`; `state/invariants.ts#assertStateInvariants`.
- `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents`; `scoring.ts#scoreFarmRun` / `#computeDetailedNav`; `state/nav.ts#detailedNavSync`; `observe.ts#buildObservation`; `observe-alerts.ts#perennialPaybackAlerts:898-906`; `tools/registry/field-work.ts#fieldWorkToolEntries`.

## Method

Traced registry → schemas → availability → dispatcher → handler → engine mutation → observation → ledger/NAV → invariants by direct reads and symbol searches. Verified bearing-age arithmetic directly from `PERENNIAL_PROFILES` and `harvestBlock`; checked advisory yield filtering, duplicate-establishment and sale gates, lien behavior and NAV buckets.

## Evidence classes used

- **source-verified** for current traces, arithmetic and finding status.
- **committed-artifact** for `lat.md/` docs and root docs.
- **historical** for prior-audit leads.
- **runtime-probed**: none (no dispatcher probe, test, check chain, script or live provider).

## Re-status of prior findings

- **F17-01 — STILL OPEN (source-verified arithmetic):** bearing ages 4/3/3/5 vs one-year horizon; `harvestBlock:477` rejects `age < bearingAgeYears`.
- **F17-02 — FIXED (re-verified):** advisory yield history filtered from the biennial mean.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and strawberry-cycle profitability **not runtime-probed**.
- Bearing-age impossibility proven from source; no horizon change made.

## Caveat

Source snapshot at `b170effb`. Other agents may edit source in parallel. A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`; changed files `src/farmbench/engine/lender.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/field-work.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
