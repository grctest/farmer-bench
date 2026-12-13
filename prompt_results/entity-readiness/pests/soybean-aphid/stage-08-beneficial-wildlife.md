# Stage 8 - Beneficial and wildlife interaction

Question: do live beneficial suppression and `wildlifeFieldFactor` interact with the same aphid pressure, and is `beneficialFieldFactor` advisory?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | aphid-targeting beneficials | `src/farmbench/engine/beneficials.ts:24-39` (`lady_beetle`, `lacewing`) | source-verified | pass |
| Executed | release tool | `release_beneficials`; `beneficials.ts#releaseBeneficials` per `lat.md/precision-agronomy.md:67` | source-verified | pass |
| Effective | live suppression in the quality call | `beneficials.ts:335-383`; `src/farmbench/engine/agronomy.ts:1687-1692` | source-verified | pass |
| Effective | wildlife shares the call | `agronomy.ts:1693`; `src/farmbench/engine/wildlife.ts:506-532` | source-verified | pass |
| Honest | scouting helper not settlement | `src/farmbench/tools/registry/field-work.ts:789-793` | source-verified | pass |

## Trace

For an aphid-selected stand, active lady-beetle or lacewing releases reduce the pest-quality loss by the strongest single efficacy (never stacked), with persistence and expiry from dated records. The wildlife factor multiplies into the same result independently. `beneficialFieldFactor` is used only by the `scout_field` advisory readout.

## Verdict

Beneficial/wildlife interaction: **fully functional**.
