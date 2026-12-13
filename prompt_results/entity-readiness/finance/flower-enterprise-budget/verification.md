# Verification - flower enterprise budget

Date: 2026-12-13. Workspace: `/workspace/farmer-bench`. Source-only audit.

## What was done

- Read the design map: `lat.md/enterprise-economics.md`, `lat.md/finance.md`,
  `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/marketing-channels.md`,
  `lat.md/events-markets.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`,
  `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/state-model.md`,
  `lat.md/state-seams.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`,
  `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` (via the shared read of the lat map).
- Read current source: `src/farmbench/engine/flower-enterprise.ts`,
  `src/farmbench/engine/flower-quality.ts`, `src/farmbench/engine/flower-contract.ts`,
  `src/farmbench/engine/flower-quality.ts`, `src/farmbench/catalog/economics.ts`,
  `src/farmbench/catalog/data/crops/cut_flowers.json`,
  `src/farmbench/catalog/data/crops/sunflower_flowers.json`,
  `src/farmbench/tools/registry/diversification.ts`,
  `src/farmbench/tools/registry/market-channels.ts`,
  `src/farmbench/tools/registry/markets.ts`, `src/farmbench/engine/labor.ts`,
  `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/crop-completion.ts`,
  `src/farmbench/engine/crop-zone-commit.ts`, `src/farmbench/engine/observe-views.ts`,
  `src/farmbench/engine/observe-alerts.ts`,
  `src/farmbench/engine/infrastructure-assets.ts`,
  `src/farmbench/engine/infrastructure-service.ts`,
  `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/ledger.ts`,
  `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/engine/markets.ts`,
  `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/value-added-processing.ts`.
- Checked every named helper for live callers with grep (`flowerEnterpriseBudget`,
  `flowerEnterpriseObservation`, `settleFloristDemand`, `floristDemandCapBunches`,
  `flowerDemandHeadroom`, `advanceFlowerEnterpriseNight`, `disposeFlowerLot`,
  `flowerDemandRolloverSnapshot`).

## What was not run

- No test suite or check chain (`bun test`, `vitest`, `check-all`, `lat check`).
- No dispatcher probe, app run or live model provider.
- No fixed-seed 365-day season.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence classes used

- **source-verified**: current `src/` reads (all findings and stage claims).
- **committed-artifact**: none used.
- **runtime-probed**: none (not re-probed).
- **historical**: prior FBE-02..FBE-06 ids for cross-checking only.

## Environment

- No Input/output (EIO) errors; all paths read successfully.
- `rg` is not installed; the built-in search and `grep` were used.

## Limits

- Source-derived arithmetic proves the missing cost lines and bypassable gates; it cannot prove a dispatcher path succeeds. No runtime success is claimed.
- Economic viability is not established: no flower run, no flower baseline, and the catalog bunch gross is a ceiling, not margin.
