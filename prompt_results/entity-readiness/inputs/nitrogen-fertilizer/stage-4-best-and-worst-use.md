# Stage 4 — Best and worst use (`fertilizer-n`)

Persona: seed `1` (declared), `realism_v1`, canonical `standard` opening,
365-day horizon. Runtime not re-probed. All claims **source-verified**.

**Stage result: partially functional** — the good/bad mechanics exist and are
observable, but the live urea-incorporation penalty is weaker than documented
(F-N-3) and the retention factor can be caller-inflated (F-N-1), so the
good-vs-bad outcome differential is not trustworthy end to end.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| E Exposed | pass | Stage tags are accepted at `createFertilizerWorkOrder` (:1492-1509); `isSplitNStage` allows only `pre_plant|side_dress|top_dress` (nutrient-timing.ts:220-226) | source-verified |
| R Reachable | pass | Best use reachable with `growth_stage` (declared alias) + `incorporation_planned` handler path; the documented alias `growth_stage_at_application` is not declared (F-N-2) | source-verified |
| X Executed | pass | `splitNitrogenEfficacy` and `ureaIncorporationEfficacy` called from `nitrogenRetentionEfficacyForOrder` (crop-operations.ts:504-514); burn factors called from `applyCropNutrientUptake` (crop-nutrients.ts:284-311) | source-verified |
| F Effective | partial | Split 0.67 / 0.75 / 1.0 applied (nutrient-timing.ts:243-265); N burn floor 0.3 at soil N/total > 1.4 (spatial-nutrients-spray-health.ts:69-72, :250-269); rain-driven urea 0.55 unreachable live (F-N-3) | source-verified |
| O Observable | pass | `warnings` (`single_pass_upfront`, `same_stage_split`, `corn_underfed`, `wet_spring_loss`), `get_nutrient_status` sufficiency, `get_fertilizer_applications` | source-verified |
| S Settled | pass | Retention is baked into delivered `nitrogenKgHa` at completion and persists in soil; no separate re-settlement | source-verified |
| P Repeatable | partial | Two distinct staged passes are rewarded, but the stage tags are caller-supplied with no cross-check against the stand stage (except top-dress cutoff), so "genuine split" can be claimed by tagging | source-verified |

## Good use (source-verified)

- Two N applications tagged to **distinct** stages yield `efficacyFactor: 1.0`;
  two in the same stage `0.75`; a single upfront pass `0.67`
  (`engine/nutrient-timing.ts#splitNitrogenEfficacy`, :243-265).
- Untagged N passes are treated as `pre_plant` rather than bypassing the loss
  (`nitrogenRetentionEfficacyForOrder` :485, :560).
- Corn guidance is state-derived: `authoritativeCreditedNRecommendation`
  (nutrient-recommendations.ts) nets manure/OM/nitrate credits; the order echoes
  `creditedNRecommendation` and `corn_underfed` warnings
  (registry-work-orders.ts:1603-1667). MRTN 135-160 after soybean / 185-218
  after corn at ref 148 (`lat.md/nutrient-herd-detail.md#Recommendations`,
  `catalog/data/realism/calibration.json:212`).
- Incorporation planned avoids the urea efficacy haircut
  (nutrient-timing.ts:315-329).

## Bad use / penalties (source-verified)

- **Over-application:** `RATE_ABOVE_MAX` from `fertilizerMaxRateLbPerAcre`
  (:1472-1488); below the cap, excess soil N still burns roots via
  `burnFactorsForSoil` (`N_BURN_RATIO_TRIGGER=1.4`, `N_BURN_FLOOR=0.3`,
  `N_BURN_SLOPE=0.25`) folded into `nutrientQuality` at
  crop-nutrients.ts:292-305.
- **Out-of-window top dress:** `TOP_DRESS_CUTOFF` when stage is
  flowering/grain_fill/mature (`isTopDressPastCutoff`, nutrient-timing.ts:268-292;
  field-level gate :1517-1535, per-zone gate :1735-1760).
- **Fall anhydrous on warm soil:** `FALL_N_GATED` before day 274 or soil ≥10 °C
  (`fallAnhydrousAllowed`, nutrient-timing.ts:22-29; `fallNitrogenOrderCheck`
  at :1792-1813), with retained N reduced by `wetSpringRetention` (:35-53).
- **Expired stock:** `EXPIRED_PRODUCT` from persisted lot markers
  (`fertilizerLotExpiryDay`, registry-work-orders.ts:1541-1565).
- **Stale/carryover:** nitrate decay `nitrateCreditDecay` (60-day half-life,
  nutrient-timing.ts:128-142) used in the credited-rate readout
  (:1617-1632); soil N persists across ticks through `applyNutrientFlux`.
- **Unincorporated urea:** delivered N is reduced to `0.8` in the live path
  because `rainMmBeforeIncorporation` is hardcoded to 0
  (crop-operations.ts:509-513); the published `0.55` after ≥15 mm rain
  (nutrient-timing.ts:320-324) is reachable only through the uncalled
  `ureaIncorporationEfficacyFromHistory` (:106-126) — see F-N-3.

## Complete trace

- Public tool/action + schema, registration, handler, engine mutation, scheduler,
  persisted state, observation, ledger/NAV: identical anchors to
  [stage 3](stage-3-application-mechanics.md). The "effective" variable here is
  `nutrientQuality` (crop-nutrients.ts:297-311) and delivered `nitrogenKgHa`
  (fertilizer.ts:79); both are consumed by agronomy/harvest, not by caller labels.
- Exact source symbols listed in the matrix plus
  `engine/spatial-nutrients-spray-health.ts#burnFactorsForSoil`,
  `engine/nutrient-timing.ts#splitNitrogenEfficacy`, `#isTopDressPastCutoff`,
  `#ureaIncorporationEfficacy`, `#wetSpringRetention`,
  `engine/crop-nutrients.ts#applyCropNutrientUptake`.

## Notes

- No runtime N-rate comparison was executed; the good/bad differential is
  established only at the formula level (source-derived), not by a measured
  harvest delta. See [stage 8](stage-8-profit-and-repeatability.md).
