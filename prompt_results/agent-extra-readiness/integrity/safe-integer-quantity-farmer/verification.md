# Verification and method

## Scope

- Project: `/workspace/farmer-bench` (FarmBench), current `realism_v1` tree.
- Lens: inventory quantities and money fields stay non-negative safe integers.
- Fixed setup for any cited probe: `--seed 1`, 365-day season, public tool surface.

## What was done

- Read `README.md`, `lat.md/core-primitives.md`, `lat.md/invariants.md`, `lat.md/finance.md`, `lat.md/engine-support.md`.
- Traced `assertNonNegative`, `assertSafeInteger`, `assertNonNegativeInteger`, `toScaledInteger`, the unit converters (`lotQuantityKg`, `kgToLotUnit`, `consumeInventoryQuantity`, `consumeFertilizerInventory`), the post-harvest tool path and the dispatcher commit.
- Grepped every caller of the guards and converters and every `length`-independent storage write cited.
- Re-verified every finding at its cited source location.

## Evidence classes

- **source-verified** - file/symbol pair plus live-caller chain. Used for every finding.
- **fixed-seed dispatcher probe** - not used; the overnight re-run rules forbid the app, dispatcher probes and the full test suite.

## Not probed (environment restriction, not a source finding)

- No `--seed 1` season, no dispatcher run, no test suite, no model provider. Runtime is marked **not re-probed**.
- No EIO/mount errors occurred in this target folder; no path was skipped.

## Reading limits

- Focus docs read in full; source read at the cited ranges.
