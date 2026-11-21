# Stage 2 — Guidance (MRTN, credits, immobilization)

The agent needs public guidance for corn-after-soybean vs corn-after-corn, soybeans, alfalfa credits, and cereal-rye immobilization gross-ups.

## Intended behavior

`lat.md/nutrient-herd-detail.md#Recommendations` specifies: `cornMRTNNitrogenBand` returns 135–160 lb N/ac after soybean (MRTN 148) and 185–218 after corn (MRTN 202) from CROP 3073; the 30–50 lb soybean credit is already embedded in the corn-after-soybean band and must not be subtracted twice; `ALFALFA_NITROGEN_CREDIT_BANDS` holds good/fair/second-year credits; `cerealRyeImmobilizationPenaltyLbAc` grosses up N for late-terminated rye.

## What works now

All engine functions exist and are correct in isolation (`src/farmbench/engine/nutrient-recommendations.ts`):

- `CORN_MRTN_BANDS` at line 38 (soybean 135/160/148, corn 185/218/202); `cornMRTNNitrogenBand` at line 70 maps alfalfa onto the soybean band with a documented note (lines 82-84).
- `SOYBEAN_NITROGEN_CREDIT_BAND` at line 107 (`embeddedInCornAfterSoybeanMrtn: true`) and `cornNitrogenRecommendation` at line 427 implement the no-double-count rule explicitly: `appliedCreditLbNPerAcre = max(0, credit − embedded)` at lines 495-498.
- `ALFALFA_NITROGEN_CREDIT_BANDS` (line 144), `cerealRyeImmobilizationPenaltyLbAc` (line 159, 30 lb when rye terminated <10 days before planting), `legumeNitrogenCreditLbAc` (line 183), `mrtnPriceRatioCheck` (line 229), `phosphorusPotassiumLimeGuidance` (line 311) are all implemented.

Public tools verified by probe:

- `get_corn_mrtn_n_rate_band` (`src/farmbench/tools/registry/observe.ts:565`) returned the exact soybean band, corn band, and alfalfa→soybean band with a `provisional` edition. With `fieldId`, it applied the latest completed nitrate test: band 135–160 → 107.9–132.9 lb N/ac after a test (`probe-nitro-flow.ts`), and `adjustmentsApplied: ['soil_test_nitrate']`.
- `get_soybean_nitrogen_guidance` (`src/farmbench/tools/registry/observe.ts:1250`) returned `no_routine_n` with `routineNitrogenRateLbNPerAcre: null` and the limitation text.

## What is broken or missing now

- **`cornNitrogenRecommendation` is not a public tool** (NM-1, High). Its only live caller is `src/farmbench/tools/registry-work-orders.ts:604`, which uses it merely to emit a `corn_on_corn_underfed` *warning* when the posted rate is below the band minimum. The alfalfa point credits, cereal-rye immobilization gross-up, manure/OM credits, fall plan, rescue factor, price-ratio check and P/K/lime guidance it computes never reach any tool result. A steward cannot obtain a credit-adjusted rate from the public surface.
- **Alfalfa credits never surface.** `get_corn_mrtn_n_rate_band` reports `minimumRateLbNPerAcre:135, …, previousCropId:'alfalfa'` but its `nitrogenCredits` block (`src/farmbench/tools/registry/observe.ts:721-732`) only reports residue/manure/OM; `organicMatterCreditLbNPerAcre: 0`, `appliedToBand: false`, and the `limitation` says legume credits are not applied. There is no `get_alfalfa_credit` tool and no `ALFALFA_NITROGEN_CREDIT_BANDS` output anywhere on the dispatcher. The full engine credit function `legumeNitrogenCreditLbAc` is likewise unexposed.
- **Cereal-rye immobilization is unreachable.** `cerealRyeImmobilizationPenaltyLbAc` is called only inside `cornNitrogenRecommendation` (`src/farmbench/engine/nutrient-recommendations.ts:500-505`); no tool accepts `coverCropId='cereal_rye'` plus termination gap. An agent cannot gross up a rye-terminated corn rate.
- **`SOYBEAN_NITROGEN_CREDIT_BAND` itself is unpublished at runtime** — the `get_corn_mrtn_n_rate_band` result mentions `embeddedSoybeanCreditLbNPerAcre` indirectly through `cornNitrogenRecommendation` only, which is not exposed. The exposed band just carries the raw 148 band.
- Minor: the `UNSUPPORTED` branch of `get_corn_mrtn_n_rate_band` reports `supportedPreviousCrops: ['corn','soybean']` (`observe.ts:595`) even though `cornMRTNNitrogenBand` accepts `'alfalfa'` (NM-9, Low).
- Minor: the published band is solved at a 0.10 N:corn price ratio, but `catalog/data/products/fertilizer.json:9` prices N at $0.55/lb, so the live ratio is ~0.12. `mrtnPriceRatioCheck` would flag it, but the exposed band tool never calls it (NM-10, Low).

## Exact fixes

1. Register a read-only `get_nitrogen_recommendation` tool in `src/farmbench/tools/registry/observe.ts` that forwards the agent's `{previousCropId, coverCropId, coverTerminationDaysBeforePlanting, alfalfaStandQuality, manureLbNPerAcre, organicMatterPct, soilNitrateLbNPerAcre, fallPlan, rescue, priceCheck, pkLime}` to `cornNitrogenRecommendation` and returns the whole `CornNitrogenRecommendation`. Cite `[[nutrient-herd-detail#Nutrient management and herd detail#Recommendations]]`.
2. In `get_corn_mrtn_n_rate_band`, replace `supportedPreviousCrops: ['corn','soybean']` with `['corn','soybean','alfalfa']` at `src/farmbench/tools/registry/observe.ts:595`.
3. Call `mrtnPriceRatioCheck` in `get_corn_mrtn_n_rate_band` with the live catalog N and corn prices and publish `withinPublishedRange`/`note`, or re-solve the band at the current $0.55/lb N price; do not silently keep a stale ratio.
