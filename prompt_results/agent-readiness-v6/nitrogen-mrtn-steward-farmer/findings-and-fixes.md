# Findings and fixes

Severity-ranked findings re-derived from current source with exact symbol fixes and regression scenarios.

Frame: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

| ID | Severity | Title | Primary evidence |
|---|---|---|---|
| V29-01 | Medium | Advertised nitrate-credit decay has no production caller | engine/nutrient-timing.ts#nitrateCreditDecay:126 |
| V29-02 | Medium | MRTN read tool publishes the raw band, not the credited rate the builder enforces | observe.ts#get_corn_mrtn_n_rate_band:676; nutrient-recommendations.ts#authoritativeCreditedNRecommendation:454; registry-work-orders.ts:1113 |
| V29-03 | Low | Credit-band constants are dead metadata | nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_BAND:177; #ALFALFA_NITROGEN_CREDIT_BANDS:214 |

## V29-01 — Advertised nitrate-credit decay has no production caller (Medium)

**Evidence class:** source-verified

`nitrateCreditDecay` is exported and documented as the decay applied to nitrate credits, but a whole-tree caller search finds only its definition. `wetSpringRetention` is applied through nutrient-recommendations.ts:356 and `soilTestNitrateCredit` is read by field-work.ts:781/observe.ts:728, but no path invokes decay (source-verified).

**Fix:** Call `nitrateCreditDecay` from `authoritativeCreditedNRecommendation` using the persisted soil-test date and current clock day, or delete the helper and its prose claim if decay is intentionally out of scope.

**Positive regression:** Two identical fields with nitrate tests 30 days apart: the older credit is smaller in the credited rate and the rate rises accordingly.

**Negative regression:** Grep finds at least one production caller of `nitrateCreditDecay` outside nutrient-timing.ts.

## V29-02 — MRTN read tool publishes the raw band, not the credited rate the builder enforces (Medium)

**Evidence class:** source-verified

The read tool reports `cornMRTNNitrogenBand(previousCropId)` directly (observe.ts:676). The fertilizer work order uses `authoritativeCreditedNRecommendation` (registry-work-orders.ts:1113), which subtracts credits once (nutrient-recommendations.ts:611-634). An agent planning from the advertised band will over-apply on credited ground (source-verified).

**Fix:** Return the same credited breakdown (rate, applied credit, creditKinds) from the read tool alongside the band, or rename the output `rawBandOnly`.

**Positive regression:** Corn-after-soybean with recorded credits: tool `recommendedRateLbNPerAcre` equals the rate the builder charges.

**Negative regression:** Feeding the tool output straight into `fertilise_field` must not post a rate above the credited recommendation.

## V29-03 — Credit-band constants are dead metadata (Low)

**Evidence class:** source-verified

Both exported band objects have no production caller; the live path uses the point constants `SOYBEAN_NITROGEN_CREDIT_LB_AC` (:174) and `ALFALFA_NITROGEN_CREDIT_LB_AC` (:204) (source-verified).

**Fix:** Consume the bands in `cornNitrogenRecommendation` to bound the point credits, or delete them and update the prose that cites them.

**Positive regression:** A band lookup and the credited-rate breakdown agree on the applicable soybean/alfalfa credit range.

**Negative regression:** An out-of-band alfalfa stand quality is clamped to the published band.
