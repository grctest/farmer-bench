# 02 — Installation

Tile install cost and design coefficient must be priced, not cosmetic.

## Intended behavior

`lat.md/finance.md#Ledger` describes install postings.

## What works now (source-verified)

- **D-06 FIXED:** `install_tile` derives a `TileSystem` from `spacingM`/`depthM` (`src/farmbench/tools/registry/field-work.ts:938-940`), prices via `tileInstallationCostCents` (`:977`) and calls `installTile(..., system)` (`:1013-1024`). Cash/ledger posting retained.

## What is broken or missing now

- No structural break found in this stage.

## Exact fixes

1. None; preserve the design-cost regression.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
