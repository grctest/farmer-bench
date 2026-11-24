# Stage 4 — Installation

Installation must post cash/ledger and respect capped, dated records.

## Intended behavior

`lat.md/finance.md#Ledger` describes the cost posting.

## What works now (source-verified)

- `installWildlifeControl` charges per-acre cost, posts a balanced `crop_protection`/`cash` pair and stores a dated record (`src/farmbench/engine/wildlife.ts:433-489`).
- **WF-02 FIXED:** expired controls are filtered before the 4-record cap (`:427-430`), so re-installation is possible.

## What is broken or missing now

- No structural break found in this stage.

## Exact fixes

1. None; preserve the re-install-after-expiry regression.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
