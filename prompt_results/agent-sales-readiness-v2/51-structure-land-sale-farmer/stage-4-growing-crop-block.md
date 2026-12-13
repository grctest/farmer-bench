# Stage 4 - Growing-crop block

Question: verify that a parcel under a growing crop is rejected explicitly rather than silently.

## What works

- `sell_land` finds a field on the parcel whose stand blocks sale: `standBlocksLandSale` returns true for any stand that is not `failed` and not `valuation.kind === 'perennial'` (`src/farmbench/tools/registry/leases.ts:266-271,1108-1120`).
- The rejection is explicit: code `PRECONDITION_FAILED`, `reason: 'a growing crop stand occupies the parcel'`, `rejectionCode: 'CROP_STAND_BLOCKS_SALE'`, plus `standStage`, `fieldId`, `enablingTool: 'terminate_crop'` with `enablingArgs {fieldId, cropId}` and `alternativeEnablingTool: 'harvest_field'` (`leases.ts:1114-1140`). No state mutation happens before it.
- The success payload reports `clearedStands` (fields on the parcel with non-blocking stands) so the agent sees what was allowed.
- Perennial blocks do not block, matching the description ("live growing annual crop").

## What is broken or missing

- No defect found: the block is explicit, actionable and pre-settlement.
- Edge: a `failed` stand does not block, so a parcel with a failed crop can be sold - correct, it is not growing.

## Fix

No fix required.
