# Stage 4 - Growing-crop block

- Status: **works** (explicit rejection, by design).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/leases.ts#standBlocksLandSale` (263), sale guard (1094-1121).

## What works

- The guard scans fields on the parcel and refuses with `PRECONDITION_FAILED`, `reason: 'a growing crop stand occupies the parcel'`, `rejectionCode: 'CROP_STAND_BLOCKS_SALE'`, `standStage`, `enablingTool: 'terminate_crop'` with `enablingArgs {fieldId, cropId}` and `alternativeEnablingTool: 'harvest_field'` (`leases.ts:1100-1121`). The refusal is explicit and leaves state untouched.
- `standBlocksLandSale` returns false for a failed stand and for a perennial stand, so a dead annual crop or a perennial block does not wedge the parcel forever.
- Non-blocking stands that are removed with the parcel are reported in `clearedStands` on the successful result.

## What is broken

No functional defect: the lens title ("land sales blocked under a growing crop") is the documented behaviour. A mature, harvest-ready stand still blocks until harvested or terminated, which is intended and has two named remedies.

## Fix

None required; the block names both remedies.
