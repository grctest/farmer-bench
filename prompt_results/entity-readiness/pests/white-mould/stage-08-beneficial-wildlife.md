# Stage 8 - Beneficial and wildlife interaction

Question: do live beneficial suppression and `wildlifeFieldFactor` interact with the same white mould pressure, and is `beneficialFieldFactor` advisory?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | beneficial profiles | `src/farmbench/engine/beneficials.ts:24-60` | source-verified | pass |
| Effective | suppression is pest-id keyed | `beneficials.ts:360-383` | source-verified | pass |
| Effective | no beneficial targets white_mould | `beneficials.ts:24-60` (all targets are insect ids) | source-verified | gap (WLD-WM-L4) |
| Effective | wildlife factor shares the quality call | `src/farmbench/engine/agronomy.ts:1693`; `src/farmbench/engine/wildlife.ts:506-532` | source-verified | pass |
| Honest | scouting helper not settlement | `src/farmbench/tools/registry/field-work.ts:789-793` | source-verified | pass |

## Trace

For a white-mould-selected stand, `cropRelevantBeneficialSuppression` narrows to the profile id and no beneficial targets it, so releases return exactly 1 for this entity. The wildlife factor is independent and still multiplies into the same quality result. `beneficialFieldFactor` remains advisory.

## Verdict

Beneficial/wildlife interaction: **partial** - wildlife path live, no biological control path for this disease.
