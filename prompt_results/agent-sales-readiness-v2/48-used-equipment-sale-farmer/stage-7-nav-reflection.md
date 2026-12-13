# Stage 7 - NAV reflection

Question: does the removed machine and posted cash change the scored machinery bucket?

## What works

- `collectRawSums` prices the machinery bucket from persisted `machine.resaleValueCents` (`src/farmbench/engine/scoring.ts:814-817`); the bucket is folded into `navAssetTotalCents` (`scoring.ts:925,984,1007`) with basis label `basis` (`NAV_BUCKET_BASES`, `scoring.ts:145`).
- On sale the machine is removed from `state.machinery.machines` (`src/farmbench/engine/equipment-acquisition.ts:83-103`) and cash increases by net proceeds, so NAV moves by `+proceeds - removedResale`, plus the gain/loss already reconciled through equity.
- Forced liquidation applies a machinery haircut (`FORCED_LIQUIDATION_HAIRCUTS`, `scoring.ts:1086` machinery 0.75), so both bases react.

## What is broken or missing

- Because NAV uses stored `resaleValueCents` while the sale pays `realisticResaleValueCents`, the NAV drop on sale is not equal to the cash received: for opening-fleet machines NAV removes more than proceeds. See FB-48-01.
- Otherwise no defect: removing the machine and posting cash both move the score.

## Fix

See FB-48-01.
