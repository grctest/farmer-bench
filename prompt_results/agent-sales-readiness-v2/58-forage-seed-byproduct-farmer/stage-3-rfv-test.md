# Stage 3 - RFV test

- Status: **works** (the test changes the quote).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/forage.ts#testForageLot` / `#advanceForageNight` RFV resolution (`:900-940`), `FORAGE_TEST_TURNAROUND_DAYS`, `FORAGE_TEST_COST_CENTS`, `MAX_FORAGE_TESTS`, `src/farmbench/tools/registry/markets.ts:792`.

## What works

- A paid lab test (4,500c) resolves after three days on the `forage` stream: RFV is the lot quality plus bounded noise, the lot's `valueCentsPerKg` is multiplied by a factor clamped to [0.6, 1.2] (floor 6c), and `testedRfv` is stamped on the inventory lot.
- The sale reads `testedRfv` (default 100) and multiplies the catalog price by `clamp(rfv/100, 0.6, 1.2)` before spoilage and settlement (`markets.ts:792-813`). So the test is not an advisory notice - it moves the settled price.
- Untested hay sells at the neutral 100, so the test is optional but informative.

## What is broken

The sale casts the lot to read the field (`markets.ts:792`) even though `testedRfv` is a declared `InventoryLotState` field (`storage-state.ts:178`) - a needless cast that hides schema drift.

## Fix

Read `lot.testedRfv` directly.
