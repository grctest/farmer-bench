# Gate 8 — Valued and refused correctly

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Wool grade | `woolGradeForHerd` (animal-enterprises.ts:43) delegates to `fleeceConditionGrade(herd, ordinal, false)` (livestock-husbandry.ts:1978) → `A`/`B`/`C`; value `lb × 113c × gradeMultiplier(grade)` (:285-289). |
| Wool lot | `WOOL-<year>-<herd>`, `productId:'wool'`, `grade`, `valueCents` (:304-313). No `origin`/`storageQuality` metadata. |
| Lamb/cull carcass | `sheepCarcassGradeForHerd` (livestock-processing.ts:427): `processing` if quarantined; demerits for condition<2.5/health<80, condition<2/health<70/weight≤0, and `lame_ewe` cull class (:419-423). |
| Withdrawal | enforced by sale gate `withdrawalTicksRemaining` (`lat.md/livestock-systems.md:27`), not by the carcass grade itself. |
| Auction / processor | `auctionSale` (livestock-processing.ts:677), `processorDeliveryAcceptance` (:964). |
| Relabel bypass | no caller grade parameter on `shearWool`/`sheepCarcassGradeForHerd`; grade is state-derived. **source-verified** |
| Evidence class | **source-verified**. |

Wool is graded once at shear; a later worsening of fleece condition cannot downgrade the stored lot (see findings).
