# 95 Findings and fixes (ranked)

Resolved — not re-reported: MX-04 variety rows (`varieties.json:95-127`), MX-05 `FL-` prefix
(`crop-completion.ts:1492`), MX-06 `flower_cull` vs `oil_crush` (`markets.json:101-149`),
AUD-02 heat rules for flowers (`timing-curves.ts:682-695`).

## MX-A — Medium — Flower blocks cannot use `record_crop_plan`
`recordCropPlan` returns `NON_BUSHEL_LOT` for any flower crop (`crop-plan.ts:312-314`);
`cropPlanBudget` throws (`:165-169`). Mixed planning (acres, rotation intent, variance) is
oilseed-only; the flower block is unplannable through the shared tool.
**Fix:** in `src/farmbench/engine/crop-plan.ts#recordCropPlan` accept flower crops with a
bunch-denominated plan shape (targetYieldBunchPerAcre/expectedPriceCentsPerBunch) and in
`#cropPlanBudget` branch on `isFlowerCropId` instead of throwing; keep `NON_BUSHEL_LOT` only
when a bu-denominated plan is submitted for a flower crop.
**Regression +:** flower plan records; budget computes ¢/bunch break-even.
**Regression −:** flower plan with bu fields still refused; oilseed plans unchanged.

## MX-B — Medium (=MX-07, confirmed open) — No separate flower NAV line
`NavBreakdown` (`scoring.ts:70-116`) and `computeDetailedNav` (`:1615-1667`) expose no flower
aggregate; only per-lot `lotLines` (`zone-observability.ts:263-291`) allow manual summation.
**Fix:** add optional `flowerInventoryCents`/`flowerGrowingCents` to `NavBreakdown` in
`src/farmbench/engine/scoring.ts`, computed inside `computeNav` from the same inventory/growing
readers (subset of existing buckets, like `automationAssets` precedent `:83-88` — audit field,
excluded from assets double-count), and surface in `computeDetailedNav`.
**Regression +:** mixed fixture → flower subtotal equals sum of flower lotLines; total NAV unchanged.
**Regression −:** non-flower states report absent/0 and identical totals (hash-safe optional).

## MX-C — Low — No flower rotation interval calibrated
`ROTATION_INTERVAL_YEARS` (`crop-quality.ts:1643-1659`) omits both flower ids → interval 0
(`field-history.ts:150`). Host-group (sclerotinia) pressure still prices cross-crop succession.
**Fix:** add `cut_flowers: 2, sunflower_flowers: 2` (or calibrated values) to
`ROTATION_INTERVAL_YEARS` in `src/farmbench/engine/crop-quality.ts`, mirroring sunflower.
**Regression +:** flower-after-flower next year → interval reason + penalty in `rotationAcceptance`.
**Regression −:** first-year flowers unchanged; oilseed intervals unchanged.

## MX-D — Low — History yield = last cut × cuts (shared with 94 HI-D)
`crop-completion.ts:1524`. **Fix:** accumulate per-cut yield in `FlowerCuttingState`
(`flower-contract.ts:150-157`) and write the sum. **Regression +/−:** as 94 HI-D.
