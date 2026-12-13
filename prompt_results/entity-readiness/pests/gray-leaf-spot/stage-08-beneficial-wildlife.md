# Stage 8 - Beneficial and wildlife interaction

Question: do live beneficial suppression and `wildlifeFieldFactor` interact with the same gray leaf spot pressure, and is `beneficialFieldFactor` advisory?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | beneficial profiles | `src/farmbench/engine/beneficials.ts:24-60` (`BENEFICIAL_PROFILES`) | source-verified | pass |
| Effective | suppression is pest-id keyed | `beneficials.ts:360-383` (`beneficialSuppression`) | source-verified | pass |
| Effective | no beneficial targets gray_leaf_spot | `beneficials.ts:24-60` (all `targetPestIds` are insect ids) | source-verified | gap (WLD-GLS-L2) |
| Effective | wildlife factor shares the quality call | `src/farmbench/engine/agronomy.ts:1693`; `src/farmbench/engine/wildlife.ts:506-532` | source-verified | pass |
| Honest | scouting helper not settlement | `src/farmbench/tools/registry/field-work.ts:789-793` | source-verified | pass |

## Trace

`cropRelevantBeneficialSuppression` narrows to the settled profile id; for `gray_leaf_spot` no beneficial profile targets it, so any release returns a suppression factor of exactly 1 for this entity. Releases are not inert overall (they target insects on the same farm), but they cannot suppress this fungal disease - biologically expected, yet it means the beneficial stage of the loop is closed for this entity. The wildlife factor is independent and still multiplies into the same quality result. `beneficialFieldFactor` remains an advisory scouting helper.

## Verdict

Beneficial/wildlife interaction: **partial** - wildlife path live, no biological control path for this disease.
