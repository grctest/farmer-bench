# 1. Catalog and smoke

## Contract
`runCatalogCommand` prints the bundle hash (exit 1 on a broken catalog); `runSmokeCommand` exercises four phases with a "not scored" notice; neither uses a provider (`lat.md/cli-commands.md#Catalog and smoke`).

## Evidence
- Command: `bun src/farmbench/cli.ts catalog check` → exit 0, JSON `kind: catalog_check`, `schemaVersion: 1`, counts (20 checkpoints, 17 crops, 75 products, ...), `catalogHash: c820ea10...`, `catalogProvenance: fc4d3060...`.
- Command: `bun src/farmbench/cli.ts smoke --seed 1` → exit 0, `kind: m0_noop_clock_smoke`, `phasesAdvanced: 4`, `finalClock: {yearIndex:0, day:2, phase:"morning", ticks:4}`, notice "This smoke test does not run farm mechanics and is not a scored benchmark run.", structured log line emitted.

## What works
- Both are store-free and provider-free; counts, hash and the not-scored notice are emitted.

## Gaps
- `runCatalogCommand` accepts only the literal `check`; other subcommands — check code / usage leads to exit 2 (documented).
- None.

## Fix
- None.

