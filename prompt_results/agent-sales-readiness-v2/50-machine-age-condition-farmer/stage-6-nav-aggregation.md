# Stage 6 - NAV aggregation

Question: trace `collectRawSums`; does the repaired machine value enter the machinery bucket?

## What works

- `collectRawSums` sums `machine.resaleValueCents` into the machinery bucket (`src/farmbench/engine/scoring.ts:814-817`), which is folded into `navAssetTotalCents` (`scoring.ts:925,984,1007`) with basis label `basis` (`NAV_BUCKET_BASES`, `scoring.ts:145`).
- Because `repairMachine` writes through `withRecomputedResale`, a repaired machine's increased resale enters this bucket immediately - the repair is not just cosmetic.
- Forced liquidation applies the machinery haircut (`FORCED_LIQUIDATION_HAIRCUTS`, `scoring.ts:1086`), so both bases see the value.
- Validity gates (`src/farmbench/validity/gates.ts#evaluateValidityGates`, 439+) are run-level publication gates (V1-V13) and do not gate or disable machine valuation helpers; they cannot make age/condition advisory-only.

## What is broken or missing

- The bucket reads the stored field, not the as-of sale quote, so it is higher than realizable proceeds until a condition write re-bases it (FB-50-01).

## Fix

See FB-50-01.
