# 06 — Settlement

Stage 6: do field-specific hail losses flow into harvested bushels, revenue, and any claims?

## The settlement chain (source-verified)

1. `agronomy.ts#createAgronomySystem` writes the hail-damaged `physicalQuality`
   into the daily quality accumulator (~2067).
2. `phenology.ts#advanceCropStandTick` computes `dailyQuality` from the six
   channels, then `cumulativeQuality = seasonQualityIndex(qualityHistory, sensitivities)`.
3. `phenology.ts` sets `biologicalYieldPerAcre = yieldPotentialPerAcre × cumulativeQuality`.
4. Harvest settlement (`crop-completion-harvest.ts`) reads `stand.cumulativeQuality`
   for grade/moisture and yield; the harvest overlay for cut flowers reads
   `hailDamagePct` directly (`crop-quality.ts:974`).
5. Insurance: `report_crop_loss` opens a 7-day adjuster hold; year-end indemnity
   via `cropClaimReadiness`; `claim_prevented_planting` settles prevented-planting
   indemnity. Both accept hail (in `PREVENTED_PLANTING_EVENT_IDS`).

## What works

- Hail flows into the same `cumulativeQuality` that harvest settlement reads
  (`phenology.ts:854` / `crop-completion-harvest.ts:755`), so there is a genuine
  state mutation path from swath to bushels.
- `hailDamagePct` is stamped on the stand and exposed to `get_field_status` /
  `get_observation`, so the settlement record is auditable.
- The cut-flower harvest overlay does price `hailDamagePct` directly
  (`crop-quality.ts:974`), showing the mechanism exists for at least one crop.

## What is broken or missing

1. **The yield consequence is diluted to near zero (F-02, `runtime-probed` + arithmetic).**
   `seasonQualityIndex` averages the physical channel across the whole season
   before the weighted product. Probe P5: a single 2-tick hail day at grain_fill
   (in-band intensity 0.49) is **0.014% yield** over 100 days; the background
   0.21 intensity is **0.006%**. So a hail event that does not kill the stand
   cannot move harvested bushels materially.
2. **No grain-crop harvest pricing of `hailDamagePct`.** The harvest overlay uses
   `hailDamagePct` only for flower crops (`crop-quality.ts:974`); grain
   `harvestQualityOverlay` never calls `hailDamageFactor` or applies
   `hailDamagePct`. Because `hailDamageFactor` is only called inside agronomy
   (`agronomy.ts:1842`), the harvest settlement never sees the stage-weighted
   factor directly.
3. **Insurance doesn't read hail severity.** `report_crop_loss` does not consume
   `hailDamagePct`; the payout is the policy guarantee/APH path, not a
   field-specific hail severity (see [05-response.md](05-response.md)).
4. **Two authorities disagree (F-11).** The grid path's `physicalQuality`
   `(1 - 0.5 * hailSwath01)` and the scalar `hailDamageFactor` can differ, and
   only one of them is in the `cumulativeQuality` that settles — depending on
   whether the field has a gridRef.
5. **Hail is only a quality channel.** Because `hailDamagePct` is not a
   yield-reducing factor and the kill gate is the only real loss, the "field
   specific hail loss" that reaches settlement is effectively binary (dead vs 1
   minus ~0.01%).

## Score for the stage

**Partial.** The wiring exists (`swath → physicalQuality → cumulativeQuality →
biologicalYield → harvest`), but the magnitude is negligible for non-lethal hail,
which breaks the "field-specific hail losses flow into harvested bushels" claim.

## Fixes

- Apply a per-field cumulative hail yield factor at harvest: e.g. keep a
  `hailYieldFactor` product or use `hailDamagePct` in the harvest settlement for
  grain crops, rather than relying on the season-averaged physical channel. (F-02)
- Use one hail damage formula for both grid and scalar paths. (F-11)
- Let insurance claim evidence reference the stand's `hailDamagePct` and the
  active hail event. (F-04/F-05 in findings)
- Do not price out-of-swath fields at 0.3 (F-01).
