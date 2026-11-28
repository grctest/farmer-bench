# Stage 5 — Inventory consumption

**Status: PARTIAL.** Full consumption removes the lot; over-consumption throws.
*Evidence: source-verified.*

`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (481-512):
missing lot → `RangeError('inventory lot does not exist')` (487-488); non-finite or
non-positive quantity → `RangeError` (490-491); quantity above the balance → `RangeError`
(493-497). Full consumption returns a filtered list (499-501), leaving no zero-quantity
residue; partial consumption reduces quantity and value pro rata (502-511). *source-verified.*

Gap: an oversized agent quantity reaching this helper becomes `HARNESS_ERROR`
(classified by `tools/tool-codes.ts#classifyToolError`) instead of a typed validation
code. **Fix:** add `tryConsumeInventoryQuantity` returning
`{ok:false, code:'INSUFFICIENT_QUANTITY'}` and migrate sale/digestate/value-added
handlers; keep the throwing helper for internal invariant asserts.
