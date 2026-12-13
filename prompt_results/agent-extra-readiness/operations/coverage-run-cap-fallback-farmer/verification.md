# Verification

## What was done

- Read `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/spatial-internals.md#Cell addressing and hashing`, adjacent scheduler sections and the root `README.md`.
- Read the coverage code in `engine/scheduler/work-orders.ts` (`coverageGridForOrder`, `rasterizeOrderCoverage`, `permilleBandsForProgress`, `advanceWorkOrder`, `assertCoverageInvariants`) and traced the fallback note through `scheduler/index.ts` and `effects.ts`.
- Enumerated every caller of `coverageGridForOrder`, `advanceWorkOrder`, `assertCoverageInvariants` and `MAX_COVERAGE_COLS`.

## What was not done (batch rules)

- No dispatcher or `--seed 1` runtime probe; no app run; no live model provider. Runtime behaviour is **not re-probed**.
- No full test suite or check chain was executed.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Environment

- No mount EIO was observed on the paths read for this prompt.

## Confidence

High on the call graph and invariant argument; the resolution-dependence of the cell-cap trigger (cells = acres / cellM²) is directly derivable from source, while the 365-day persistence of the notice is untested here.
