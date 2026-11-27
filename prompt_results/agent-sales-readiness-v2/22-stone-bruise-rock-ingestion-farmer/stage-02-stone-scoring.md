# Stage 2: Stone scoring

**Auditor question.** Trace stoneBruiseDockagePct; is a stony field's dockage computed and stored on the lot?

## Design claim

Dockage should be a computed, state-derived share that reaches the harvested lot.

## Source-verified evidence

`engine/soil-grading.ts#stoneBruiseDockagePct` (`:240-243`) returns `load * 0.04` for load 0..3; it is called at `soil-grading.ts:166`, `:293`, `engine/soil.ts:1412` and live at harvest in `engine/crop-completion.ts#completeCropWorkOrder:1735-1740` (only for `isStoneSensitiveCrop`). The result multiplies `harvestedQuantity` at `crop-completion.ts:2214` and is echoed in the work-order result at `:1751`.

## Runtime / artifact evidence

Pure-helper probe: `stoneBruiseDockagePct(0/1/2/3) = 0 / 0.04 / 0.08 / 0.12`. This is a runtime-probed pure helper, not a dispatcher-observed harvest.

## Verdict

**WORKS — dockage is computed from persisted field stone load and applied at harvest.**

## Fix

None for computation; see stage 3 for the evidence surface.

