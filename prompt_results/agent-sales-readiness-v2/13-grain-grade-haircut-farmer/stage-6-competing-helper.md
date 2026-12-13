# Stage 6 - Competing helper

Prove whether the second grade helper is dead code; record its live-caller
chain or its absence.

**Verdict: Functional - neither helper is dead, and they cannot disagree on the table.**

## Evidence matrix

| Helper | Live callers | Evidence |
|---|---|---|
| `qualityAdjustedPriceCents` | settlement choke point, contract pricing, markets tool | `src/farmbench/engine/market-sale-paths.ts:562`, `src/farmbench/engine/marketing-contracts.ts:1256`, `src/farmbench/tools/registry/markets.ts:200` |
| `gradeDiscountFromPriceCents` | elevator ticket comparison | `src/farmbench/tools/registry/logistics.ts:1876` |
| Alias `gradeDiscountCents` (market-sale-paths) | public barrels | `src/farmbench/public/engine-markets.ts:39`, `src/farmbench/public/engine.ts:533` |
| Alias `gradeDiscountCents` (elevator) | legacy table helper | `src/farmbench/engine/elevator.ts:345` |
| Shared table | one object, identity-checked | `src/farmbench/engine/grade-discounts.ts:82-83` |

## Trace

Both helpers are exported, imported by live modules and reachable from the public barrels. They compute different shapes (net price vs total discount) from the same canonical rate, so "disagreement" would require a second table, which the identity alias rules out. `GRADE_MULTIPLIERS` is also derived from the same table (`src/farmbench/engine/market-sale-paths.ts:725-743`).

## What works

- No competing authority: one table, several projections.

## What is broken

- `GRADE_MULTIPLIERS` is a frozen snapshot derived at module load from a table that is only type-level readonly (`market-sale-paths.ts:725-733`, `grade-discounts.ts:21`), so a runtime mutation would desynchronize it (GG-2, Low).

## Fix

Freeze the canonical table (`Object.freeze`) or derive the multiplier lazily.

## Evidence class

source-verified.
