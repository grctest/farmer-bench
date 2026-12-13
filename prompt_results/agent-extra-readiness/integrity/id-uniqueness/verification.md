# Verification and method

## Scope

- Project: `/workspace/farmer-bench` (FarmBench), current `realism_v1` tree.
- Lens: id uniqueness across the documented collections plus machine/operator ids, including sell/re-buy pivots.
- Fixed setup for any cited probe: `--seed 1`, 365-day season, public tool surface.

## What was done

- Read `README.md`, `lat.md/core-primitives.md`, `lat.md/invariants.md`, `lat.md/state-seams.md`.
- Traced `core/ids.ts` (all allocators), `assertUniqueIds`, `assertUnique`, `nextSequenceNumber`/`nextSequenceAfter`/`uniquePrefixedId`, `uniqueNoticeId` and its call sites, `assertNoticeStableIdReemission`, the machine buy/sell/cancel paths, field acquisition/sale, herd purchase, worker firing and the apiary/work-order high-water checks.
- Enumerated `array.length + 1` minting sites with grep and classified the reachable ones.
- Re-verified every finding at its cited source location.

## Evidence classes

- **source-verified** - file/symbol pair plus live-caller chain. Used for every finding.
- **fixed-seed dispatcher probe** - not used; the overnight re-run rules forbid the app, dispatcher probes and the full test suite.

## Not probed (environment restriction, not a source finding)

- No `--seed 1` sell/re-buy season, no dispatcher run, no test suite, no model provider. Runtime is marked **not re-probed**.
- No EIO/mount errors occurred in this target folder; no path was skipped.

## Reading limits

- Focus docs were read in full; large registry files were read at the cited ranges.
