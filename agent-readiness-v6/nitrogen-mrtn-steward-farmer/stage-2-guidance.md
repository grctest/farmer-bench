# Stage 2 — Guidance

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

get_corn_mrtn_n_rate_band (*) with previousCropId and optional field_id plus get_soybean_nitrogen_guidance (*): corn-after-soy vs corn-after-corn bands, soybean and alfalfa credits, cereal-rye immobilization, and which credits are actually subtracted.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/observe.ts#get_corn_mrtn_n_rate_band / #get_soybean_nitrogen_guidance — observe, '*'` | one entry each | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#get_corn_mrtn_n_rate_band` | previousCropId/fieldId keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation | source-verified |
| Handler | `src/farmbench/tools/registry/observe.ts#get_corn_mrtn_n_rate_band` | returns band, applies latest valid nitrate credit only | source-verified |
| Engine mutation | `src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand / #cerealRyeImmobilizationPenaltyLbAc` | bands and penalty derived from published tables | source-verified |
| Scheduler / Night caller | `N/A — advisory read` | no scheduler dependency | source-verified |
| Persisted state / invariants | `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` | nitrate credit read from persisted test | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | nutrient guidance surfaced | source-verified |
| Ledger / NAV / scoring | `N/A — no posting on guidance` | guidance is non-settling | source-verified |

## Positive path

Corn-after-soy and corn-after-corn bands differ, soybean guidance and cereal-rye immobilization are published, and a valid soil-test nitrate credit narrows the readout.

## Negative / guard path

Manure, organic-matter and legume credits are explicitly not applied by the tool; the work-order builder uses cornNitrogenRecommendation only as a warning (V29-02).

## Exact citations

- `src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand`
- `src/farmbench/engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_BAND`
- `src/farmbench/engine/nutrient-recommendations.ts#ALFALFA_NITROGEN_CREDIT_BANDS`
- `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V29-02 | Medium | credits advisory-only. |
