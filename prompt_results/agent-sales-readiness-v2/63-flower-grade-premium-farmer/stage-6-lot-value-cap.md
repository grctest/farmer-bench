# Stage 6 - Lot value cap

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Book value is a cost basis | payable = `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` | `src/farmbench/engine/market-sale-paths.ts:687` | source-verified |
| Zero quote cannot be lifted | unsellable refusal before value logic | `src/farmbench/engine/market-sale-paths.ts:597` | source-verified |
| State-only value factor exception | capped at 1.2 and only when `stateDerivedValueFactor` | `src/farmbench/engine/market-sale-paths.ts:682` | source-verified |
| Direct sale passes lot value and grade | `valueCents`, `grade` | `src/farmbench/tools/registry/market-channels.ts:1100` | source-verified |
| Florist demand passes lot value and grade | `bookValueCents`, `grade` | `src/farmbench/engine/flower-enterprise.ts:352` | source-verified |

## Trace

`settledLotPriceCents` computes the graded engine quote and the lot's per-unit booked value. When a booked value exists it pays the lesser of the two (unless a state-derived sugar-beet factor applies). No caller argument can set either side.

## What works

A stale or inflated booked value can only reduce, never exceed, the graded quote.

## What is broken

Nothing.

## Fix

None.
