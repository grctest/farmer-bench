# Stage 6 — NAV agreement

Question: confirm `computeNav` and `forcedLiquidationNav` use consistent buckets and haircuts.

## What works

- **source-verified** Both go through `navCore(state, haircuts, pricers, openingState)`:
  `computeNav` passes `RAW_HAIRCUTS` (all 1), `forcedLiquidationNav` passes
  `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:1020-1035`, `:1239-1246`).
- **source-verified** Both tables have the identical key set: `RAW_HAIRCUTS` is declared
  `Record<NavHaircutBucket, number>` over `keyof FORCED_LIQUIDATION_HAIRCUTS`
  (`scoring.ts:1080-1105`), so a missing bucket is a type error.
- **source-verified** `assembleNav` applies the same rounding and the same structure/quality
  special-casing under both tables (`scoring.ts:878-935`), including the structures-basis branch that
  differs from the book-only quality haircut.
- **source-verified** `scoreFarmRun` carries both marks at opening and terminal, sharing one fold
  when opening === terminal (`scoring.ts:1290-1340`).

## What is broken

- **source-verified** The `RAW_HAIRCUTS` constant is not exported, so external callers cannot audit the holding basis directly, while `FORCED_LIQUIDATION_HAIRCUTS` is public. The policy hash does include it, so provenance is covered.

No bucket mismatch found.
