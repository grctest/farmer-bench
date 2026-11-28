# Stage 2 — Guidance (nitrogen-MRTN steward farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

Corn-after-soybean/corn bands, soybean credit, alfalfa bands and cereal-rye immobilization are live. The read tool now discloses nitrate and reported-only credits (improvement since prior audit) but still does not emit the builder's final credited rate (V29-02 residual).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_corn_mrtn_n_rate_band` (`*`) | `observe.ts#get_corn_mrtn_n_rate_band:654-826` | source-verified |
| `get_soybean_nitrogen_guidance` (`*`) | `observe.ts:1478` | source-verified |
| MRTN bands / guidance | `nutrient-recommendations.ts#cornMRTNNitrogenBand:140/#soybeanNitrogenGuidance:127` | source-verified |
| Builder recommendation | `nutrient-recommendations.ts#cornNitrogenRecommendation:549/#authoritativeCreditedNRecommendation:454` | source-verified |
| Credit bands (dead) | `nutrient-recommendations.ts:177,214` | source-verified |

## Complete trace

- **Public tool/action & schema:** `get_corn_mrtn_n_rate_band` accepts `previousCropId` + optional `field_id`, applies latest valid nitrate credit to band bounds (`:769-786`), returns `nitrogenCredits` breakdown and `limitation` (`:810-823`); `get_soybean_nitrogen_guidance` is a `*` read tool.
- **Registration & availability:** `observe.ts#observeToolEntries`, single entries, `phase:'*'`.
- **Handler:** selects `cornMRTNNitrogenBand(previousCropId)`, rejects empty/unsupported crop (`:667-687`), fetches latest completed nitrate test (`:717-733`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** n/a (advisory).
- **Persisted state/invariants:** reads `field.soilTests`, `state.extendedSystems.compliance.manureApplicationRecords`; no write.
- **Observation/alert:** `adjustmentsApplied`, `evidenceStatus:'provisional'`, `nitrogenCredits.appliedToBand:false`.
- **Ledger/NAV settlement:** n/a.
- **Exact source symbols:** `observe.ts#get_corn_mrtn_n_rate_band`, `nutrient-recommendations.ts#cornMRTNNitrogenBand/#cornNitrogenRecommendation/#authoritativeCreditedNRecommendation`.

**Findings:** V29-02 (Low residual, substantially fixed) — disclosure now explicit but builder's exact credited rate is not emitted; V29-03 (Low) — credit-band constants dead. Corn-after-soybean vs corn bands and embedded soybean credit are source-supported.
