# Stage 4 — Pest interaction (`parasitic_wasp`)

**Verdict: Partially functional (source-verified mechanism; runtime not re-probed).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Target guild | `beneficials.ts:44`, `pests.ts:99`, `beneficials.ts:295-311` | source-verified | `corn_rootworm` → crops `corn`,`corn_early`; gate admits release only on those |
| Per-pest suppression | `beneficials.ts:350-367` | source-verified | factor `0.600` for `corn_rootworm` |
| Settlement consumes it | `agronomy.ts:1166-1170` | source-verified | `fieldPestQuality` receives `fieldPestSuppression` |
| Untreated field | `beneficials.ts:350-352` | source-verified | empty active list → factor `1`; no paired run executed |

## Complete trace

Field A release → `fieldPestQuality(..., 0.600, ...)`; field B no release → factor `1`. Difference propagates to quality/grade → sale price. Source-verified capability only; no measured seed-specific delta or control run.
