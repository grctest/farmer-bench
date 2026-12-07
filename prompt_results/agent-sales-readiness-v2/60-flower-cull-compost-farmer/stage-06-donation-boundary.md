# Stage 6 - Donation boundary

Does `lotConsumptionBlock`/`UNSOUND_LOT_GRADES` stop an unsound cull lot from being laundered through
the food-bank donation outlet for standing credit?

## Gate verdict

**Fully functional.** Cull is an unsound grade and the donation outlet reads the shared gate.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Unsound set | includes `cull` | `src/farmbench/engine/food-safety.ts:480-489` | source-verified |
| Gate | `lotGradeHoldQuarantineBlock` first | `food-safety.ts:816-825` | source-verified |
| Shared outlet | `sharedOutletLotBlock(..., 'donation', ...)` | `food-safety.ts:904-919` | source-verified |
| Donation outlet | food-bank intake reads the gate | `lat.md/community-welfare.md:25`; `src/farmbench/engine/community.ts` donation path | source-verified |
| Transfer id | engine-derived | `src/farmbench/engine/community.ts#deriveDonationTransferId` | source-verified |

## What works

- A cull flower lot is `UNSOUND_LOT` at donation, so no standing credit can be earned from it.

## What is broken

- Nothing in this stage.

## Fix

None. Keep `cull` in `UNSOUND_LOT_GRADES`.
