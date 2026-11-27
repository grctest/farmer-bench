# Stage 3: Growing and perennial value

**Auditor question.** Check growingCropValueCents and perennialStandValueCents; are they realized on sale?

## Design claim

Standing crop and perennial marks should convert to inventory value at harvest and then to cash.

## Source-verified evidence

`engine/scoring.ts:1114-1120` calls `perennialStandValueCents` and `growingCropValueCents` for the corresponding NAV buckets. `engine/crop-valuation.ts#growingCropValueCents:42-67` prices yield potential × cumulative quality × GDD progress × (reference − harvest cost), returning 0 for failed/non-annual stands; `perennialStandValueCents:70-98` caps at establishment cost. Realization is indirect: harvest converts the stand to a saleable lot (`engine/crop-completion.ts:2210+`), and sale posts cash. The 0.85 growing haircut is a legacy alias in `crop-valuation.ts:18`; scoring's `FORCED_LIQUIDATION_HAIRCUTS.growing=0.85` is the authority (`scoring.ts:785`).

## Runtime / artifact evidence

Seed-1 probe shows `growingCrops=0` and `perennialStands=0` in both opening and terminal states — the crop-only driver never carried a priced stand at a scoring boundary.

## Verdict

**PARTIAL — valuation is live and realizable via harvest+sale, but the seed-1 run provides no realization evidence for these two buckets.**

## Fix

Add a mid-season scoring scenario with a priced stand and a post-harvest cash delta.

