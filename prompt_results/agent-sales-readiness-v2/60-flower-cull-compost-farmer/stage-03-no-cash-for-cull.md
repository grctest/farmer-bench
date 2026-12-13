# Stage 3 - No cash for cull: does settlement refuse rather than mint?

## Probe

Command (not run in this source-only batch): seed 1, attempt `sell_direct` of a `cull`-graded flower lot to `florist_direct`, to `flower_cull`, and `donate` the same lot; diff cash, standing and inventory. No observed result is claimed.

## Source inspected

- Unsound gate: `food-safety.ts#UNSOUND_LOT_GRADES` includes `cull` (`:486-495`); `lotGradeHoldQuarantineBlock` (`:551-588`) returns `UNSOUND_LOT` with `enablingTool: 'sample_lot'`.
- `sell_direct` calls `lotConsumptionBlock` for non-graded, non-livestock, non-finished lots (`market-channels.ts:890-912`), so a stamped cull lot is refused before pricing.
- `settledLotPriceCents` (`market-sale-paths.ts:474-610`) returns `priceCentsPerUnit: 0` with a refusal for an unsellable/unquoted crop; a booked lot value cannot lift a zero market quote (`:595-610`).
- `GRADE_DISCOUNTS` (`grade-discounts.ts`) already has `cull: 0.65` (plus florist_a/b/c), so the prompt's suspected missing flower-cull grade is present; `DEFAULT_GRADE_DISCOUNT` is 0.05 for unknown grades (`:73`).
- Refused disposal: donation/forced-sale paths call `disposeFlowerLot` (25c/bunch) for cull flower lots (`tools/registry/community.ts:221-260`, `market-channels.ts:209-260`, `flower-enterprise.ts:665-720`).

## Assessment

Mostly works, with one inconsistency (F3, medium): the `flower_cull` channel accepts only `cull`, but a lot whose `lot.grade === 'cull'` is refused by the unsound gate before the channel grade filter, so the dedicated cull outlet is reachable only when the cull status lives in the snapshot and the stamped grade is a sound florist grade. The same cull condition is thus either blocked or sold for cash depending on representation. Fix: make the cull channel the explicit exception in `lotConsumptionBlock` (sell for disposal) or remove the cull channel and route all cull to `disposeFlowerLot`; do not let representation decide.

No mint defect found for the stamped cull path: it pays zero and charges disposal.

Runtime: not re-probed.
