# Stage 6 - NAV aggregation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/scoring.ts#collectRawSums` (766), machinery reduce (780-783), `#computeNav` (1025), `FORCED_LIQUIDATION_HAIRCUTS` (1054).

## What works

`collectRawSums` prices the machinery bucket as the sum of `machine.resaleValueCents` (`scoring.ts:780-783`) - the condition-scaled stored value every condition writer maintains through `withRecomputedResale` - not the purchase cost or a stale book figure. The holding mark therefore responds to wear (down) and repair (up), and the forced basis applies the published 0.75 machinery haircut. A leased machine is valued zero by `realisticResaleValueCents`.

## What is broken

No aggregation defect. The bucket inherits the age-basis inconsistency of stage 5.

## Fix

None here; fix at the write site.
