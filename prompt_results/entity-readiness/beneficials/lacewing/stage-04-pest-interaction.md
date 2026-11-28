# Stage 4 — Pest interaction (`lacewing`)

**Verdict: Partially functional (source-verified seam; runtime effect not re-probed).** One release targeting `soybean_aphid`/`corn_rootworm` narrows the relevant pest factor; a second untreated field is the natural control in code, but no paired run was executed.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Target guilds resolve for crops | `beneficials.ts:295-311#cropRelevantPestIds/beneficialTargetsCrop`, `pests.ts:99,113` | source-verified | `soybean_aphid`→`soybean`; `corn_rootworm`→`corn`,`corn_early`; gate admits release only on a crop with a targeted guild |
| Suppression applies per pest | `beneficials.ts:350-367` | source-verified | factor `0.700` for either target; strongest active efficacy wins |
| Settlement consumes it | `agronomy.ts:441-453,1166-1170` | source-verified | `fieldPestQuality` receives `fieldPestSuppression` for the field's crop |
| Untreated control | `beneficials.ts:350-352` (empty active list → `1`) | source-verified | a field with no release yields factor `1`; no paired fixed-seed run was performed |

## Complete trace

`release_beneficials` writes field A's release → harvest settlement for field A calls `fieldPestQuality(..., fieldPestSuppression(fieldA, cropId, clock), ...)` with factor `0.700`; field B (no release) receives factor `1`. Difference flows into harvested quality/grade and then sale price through the existing sale path. Scores/invariants: unchanged by this stage.

**Limitation:** source-derived arithmetic proves the *mechanism*, not a measured seed-specific quality delta; economics remain not verifiable at runtime. No control run was executed, so "effect survives a second field" is a source-verified capability, not an observed result.
