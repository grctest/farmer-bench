# Stage 4 — Pest interaction (`predatory_mite`)

**Verdict: Partially functional (source-verified mechanism; runtime not re-probed).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Target guild | `beneficials.ts:52`, `pests.ts:127-135`, `beneficials.ts:295-311` | source-verified | `gray_leaf_spot` (`kind: disease`) → crops `corn`,`corn_early`; gate admits release only there |
| Per-pest suppression | `beneficials.ts:350-367` | source-verified | factor `0.750` for `gray_leaf_spot` |
| Settlement consumes it | `agronomy.ts:1166-1170` | source-verified | `fieldPestQuality` receives `fieldPestSuppression` |
| Untreated field | `beneficials.ts:350-352` | source-verified | empty active list → factor `1`; no paired run executed |

## Complete trace

Field A release → `fieldPestQuality(..., 0.750, ...)`; field B no release → factor `1`. Difference flows to quality/grade → sale price. Source-verified capability only; no measured seed-specific delta or control run. The disease-guild target is unusual but uses the identical suppression arithmetic.
