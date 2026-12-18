# Stage 3 - SCC adjustment

**Persona objective:** lower herd SCC with real husbandry, and see the milk check rise. An SCC tier change must change cash, not just a number.

**Docs read:** `lat.md/livestock.md` (Dairy and processing, Welfare and husbandry), `lat.md/livestock-systems.md` (Disease and health, Aggregate tick exposure), `lat.md/community-welfare.md` (Animal care).

## Documented intent

Calibrated SCC premium/penalty/rejection lives in `CALIBRATED_DAIRY` and is applied via `sccPriceAdjustmentCentsPerCwt` (`lat.md/livestock.md`). Milk SCC bands are shared with welfare. Mastitis pressure is derived from persisted truth and applied on Night before components (`lat.md/livestock.md`).

## Traced chain (live callers)

```
livestock-tick.ts (Night)
  scc = max(80, scc * 0.75)                       // decay when no mastitis
  scc += mastitisRiskFromMissedMilking(...).sccUplift
  scc += mastitisSccUplift(..., 1) on new cases
  scc += min(200, treatedCourses * 50) on some paths
  perHeadDairyAuthority(...) -> worst cow SCC (livestock-detail-tick.ts)
  -> herd.scc
manage_livestock collect
  sccApplied = herd.scc + (parlor calibration overdue ? 120 : 0)
  -> milkAndBlock (hard block above 400k)
  -> milkComponentPricing -> milkSettlementMultiplier -> sccPriceAdjustmentCentsPerCwt
  -> lot.scc + lot.netPriceMultiplier
sell_product
  -> milkOutletBlock -> milkSettlementMultiplier -> sccPriceAdjustmentCentsPerCwt
  -> blend of lot multipliers -> cash
```

The suspected dead seam in the prompt is **not** dead in this revision: `milkSettlementMultiplier` calls `sccPriceAdjustmentCentsPerCwt` directly (`dairy-operations.ts`, line 1227), and both the collect and sale paths reach it. An SCC tier change does change the multiplier and therefore cash (P2: SCC 100k -> 1.022 discount, 400k -> 0.959).

## What works

- SCC is a persisted herd value advanced by mastitis, missed milkings and bedding pressure, decayed when healthy, and lifted from per-cow truth in individual detail (`livestock-tick.ts`, `perHeadDairyAuthority`).
- `treat_mastitis` clears cases and raised SCC and posts a real antibiotic withdrawal (`animal-care.ts#manage_dairy`), which blocks milk sale until it lapses.
- The SCC term is genuinely part of the settlement multiplier, and the lot persists it so a later herd spike does not reprice a settled lot.

## What is broken

1. **Two rejection authorities disagree.** `milkAndBlock` rejects at 400k (`MILK_SCC_THRESHOLDS.limit`, used by collect and sale), while `sccPriceAdjustmentCentsPerCwt` rejects only at 750k (`CALIBRATED_DAIRY.sccRejectCellsPerMl`). So `milkOutletBlock`'s `SCC_REJECTED` branch is unreachable in the live path, the 500-750k band is never observed, and the calibrated rejection never fires. See F-06.
2. **The penalty ladder is not monotone.** `sccPriceAdjustmentCentsPerCwt` pays +40 below 100k, **0** from 100k to 350k, -75 from 350k to 500k, and **0** again from 500k to 750k (P2: SCC 600 -> discount 1.000). Worse SCC can price better.
3. **The 350-500k penalty band is clipped.** The 400k hard block means only 350-400k is reachable, so most of the calibrated penalty band is dead.
4. **SCC hits twice.** It lowers `sccDiscount` and also lowers the welfare premium (`livestock-welfare.ts`, SCC score 10/6/1 at 200/400k) and raises `mastitis` via the 250k threshold. That may be intended but is nowhere reconciled.
5. **`milkSccDiscountFactor` is advisory only.** Its only consumer is `livestock-depth.ts#sccDiscountFactor`, a barrel re-export with no production caller.

## Fixes

- Make one SCC ladder the authority (`CALIBRATED_DAIRY`), remove the 400k hard block or align it to the calibrated reject, and make the adjustment monotone (piecewise-linear between premium/penalty/reject points) with a unit test pinning `SCC 600 <= SCC 400`.
- Publish the tier an agent is in (`premium`, `standard`, `penalty`, `reject`) on the dairy read.
- Either wire `milkSccDiscountFactor` into a read that matters or mark it advisory.
