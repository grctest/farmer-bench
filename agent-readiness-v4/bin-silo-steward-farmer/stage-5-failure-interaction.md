# Stage 5 — Failure interaction

Failed bins/silos must raise nightly shrink through the power/infrastructure path.

## Intended behavior

`lat.md/land-water#Farm utilities` describes failed storage raising shrink via the infrastructure seam.

## What works now (source-verified)

- **F-06 FIXED:** infrastructure register/inspect/repair/status tools remain reachable (`src/farmbench/tools/registry/infrastructure.ts`); failed assets are surfaced by `get_infrastructure_status`.
- **BS-06 partial:** `failedStorageSpoilageFactor` is now applied in night shrink (`src/farmbench/engine/market-system.ts:283`), so the wiring is live when a failed bin exists.

## What is broken or missing now

- **BS-06 residual:** the opening still seeds no bin/silo infrastructure records and the per-failed-bin step remains immaterial at typical lot sizes, so the path is dormant on seed 1.

## Exact fixes

1. Seed bin/silo infra in the opening; raise the step or apply it to wet-bin loss; add the `INFRASTRUCTURE_FAILED` enabling-tool mapping.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
