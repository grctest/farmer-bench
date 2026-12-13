# Stage 3 - Recommendation

Goal: `recommend_lime` with field id, required `targetPh` and optional `bufferPh`; compare per-zone t/ac output with precision-grid prescriptions; `variable_rate_apply` returns `UNSUPPORTED_PRODUCT` for `lime:*` and redirects to `apply_lime` (exact `lime` instead creates priced work orders).

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `src/farmbench/tools/registry/w3-read-tools.ts#recommend_lime` (`:266-345`), phase `*`, readOnly | source-verified |
| Field target | explicit field or first field; unknown -> `UNKNOWN_ID` (`:275-282`) | source-verified |
| Target pH | finite positive required (`:283-293`) | source-verified |
| Buffer pH | optional, caller-supplied when finite (`:294-297`) | source-verified |
| Zone basis | completed tests only (`soilTestResultAvailable`, `:298-300`), one zone per composite; otherwise a single field-fallback zone (`:314-323`) | source-verified |
| Recommendation math | `src/farmbench/engine/soil-variable-rate.ts#limeRecommendationsByZone` -> `#limeRecommendationTonsPerAcre` | source-verified |
| Basis disclosed | `basis` says completed composites or field pH fallback (`w3-read-tools.ts:336-340`) | source-verified |
| No test precondition | it deliberately falls back to field pH when no completed test exists (`:314-340`); no `SOIL_TEST_REQUIRED` refusal (F-LP-01) | source-verified |
| Enabling tool | response names `enablingTool: 'apply_lime'` (`:341`) | source-verified |
| VRA redirect | `variable_rate_apply` routes exact `lime` to `createLimeVraWorkOrders` (`src/farmbench/tools/registry/observability-variable-rate.ts:114-150`) and refuses `lime:*` with `UNSUPPORTED_PRODUCT` + `redirect: ['apply_lime']` (`:155-167`) | source-verified |
| Zone prescription writer | `src/farmbench/engine/soil-variable-rate.ts#applyVariableRateToField` is the live writer for fertilizer prescriptions; lime goes through work orders instead | source-verified |

## Trace

`recommend_lime` -> completed test composites or field pH -> `limeRecommendationsByZone` -> t/ac per zone + enabling `apply_lime`. VRA lime -> `createLimeVraWorkOrders` (one order per zone) or a redirect for `lime:*`. The recommendation is advisory and does not itself require or record a test.

## Verdict

Partially functional (source-verified). The recommendation is honest about its basis, but it can price a lime rate from an untested field pH.
