# Stage 8 - Beneficial and wildlife interaction

Question: do live beneficial suppression and `wildlifeFieldFactor` interact with the same rootworm pressure, and is `beneficialFieldFactor` correctly advisory?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | rootworm-targeting beneficials | `src/farmbench/engine/beneficials.ts:33-56` (`lacewing`, `parasitic_wasp`, `predatory_mite`) | source-verified | pass |
| Executed | release tool | `src/farmbench/tools/registry/...` `release_beneficials`; `beneficials.ts#releaseBeneficials` per `lat.md/precision-agronomy.md:67` | source-verified | pass |
| Effective | live suppression enters the quality call | `beneficials.ts:335-383` (`cropRelevantBeneficialSuppression`, `beneficialSuppression`); `src/farmbench/engine/agronomy.ts:1687-1692` | source-verified | pass |
| Effective | wildlife factor shares the same call | `agronomy.ts:1693`; `src/farmbench/engine/wildlife.ts:506-532` | source-verified | pass |
| Honest | `beneficialFieldFactor` is a scouting helper, not settlement | `src/farmbench/tools/registry/field-work.ts:789-793` (advisory scout path) | source-verified | pass |

## Trace

`fieldPestSuppression` narrows the crop-relevant pest set to the settled profile and takes the strongest active release's suppression (never stacking). For a rootworm-selected stand the three rootworm-targeting beneficials can reduce the pest quality loss; the factor is computed from dated releases with persistence and expiry. The wildlife factor multiplies into the same `fieldPestQuality` result as an independent trailing factor, so both can apply at once without either overwriting the other. `beneficialFieldFactor` is used only in the `scout_field` advisory readout, which is correct - it is not a settlement input.

## Verdict

Beneficial/wildlife interaction: **fully functional**.
