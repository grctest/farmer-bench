# Stage 3: Recommendation — lime-ph-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`recommend_lime` (`*`) with `field_id`/`fieldId`, required `targetPh`, optional `bufferPh`, per-zone t/ac output versus precision-grid prescriptions; `variable_rate_apply` returns an `UNSUPPORTED_PRODUCT` line for lime and redirects to `apply_lime` rather than settling a lime prescription.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `recommend_lime` in `w3ReadToolEntries` (`*`, read-only); `variable_rate_apply` in `observability-variable-rate.ts` | source-verified |
| Provider schema / fallback / aliases | Fallback keys for `recommend_lime` resolve to common keys (`fieldId`, `targetPh`, `bufferPh`); `variable_rate_apply` admits `productId`, `zoneRates` | source-verified |
| Dispatcher validation | Closed schema; read-only recommendation; `variable_rate_apply` validation for lime product | source-verified |
| Handler | `recommend_lime` builds `limeRecommendationTonsPerAcre`, `limeRecommendationsByZone` and an `apply_lime` enabling tool; `variableRateApply` emits `UNSUPPORTED_PRODUCT` with `redirect: ['apply_lime']` for lime | source-verified |
| Engine mutation | None from `recommend_lime`; `variable_rate_apply` performs no lime soil mutation on the rejected path | source-verified |
| Scheduler / Night caller | No scheduler caller; recommendations are advisory reads | source-verified |
| Persisted state / invariants | Recommendation is computed from persisted soil/prescription; no prescription id is stored on the eventual work order | source-verified |
| Observation / alert | Recommendation result includes zone rates and the `apply_lime` enabling tool | source-verified |
| Ledger / NAV / scoring | No settlement effect; the agent must translate recommendation into an `apply_lime` call itself | source-verified |

## Positive path

A soil test yields zones, `recommend_lime` returns per-zone t/ac from `limeRecommendationsByZone`, and the agent calls `apply_lime` with those rates.

## Negative / guard path

`variable_rate_apply` cannot settle a lime prescription and says so with `UNSUPPORTED_PRODUCT` + redirect; a caller-supplied `targetPh`/`bufferPh` is accepted as a scenario assumption and is not checked against a completed soil test.

## Exact source citations

- src/farmbench/tools/registry/w3-read-tools.ts#recommend_lime
- src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply
- src/farmbench/engine/soil-variable-rate.ts#limeRecommendationTonsPerAcre#limeRecommendationsByZone#buildManagementZones#applyVariableRateToField#applyVariableRatePrescription

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- No new finding; the redirect is correct and explicit.
