# Stage 4 — Growing-crop block

A parcel under a growing crop is rejected explicitly with named recovery tools; no silent no-op.

**Verified `[SV]`.** `standBlocksLandSale(field.cropStand)` is checked at `tools/registry/leases.ts:785-812`. On a blocking stand the handler returns `PRECONDITION_FAILED` with `rejectionCode:'CROP_STAND_BLOCKS_SALE'`, `standStage`, `enablingTool:'terminate_crop'`, `enablingArgs:{fieldId,cropId}` and `alternativeEnablingTool:'harvest_field'`. Only stands classified as growing annual crops block; cleared stands are reported in the result data (`:813-822`).

**Runtime `[RP]`.** Seed-1 opening field `F-001` has no stand, so the block path was source-verified rather than triggered; the explicit rejection code and hints are present in current source.

**Fix.** None.
