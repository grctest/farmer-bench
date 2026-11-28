# Stage 1 — Identity and profile (`predatory_mite`)

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Profile present | `beneficials.ts:49-56#BENEFICIAL_PROFILES` | source-verified | `predatory_mite`, `Predatory mites`, efficacy `0.25`, `2000¢/acre`, `28` days, target `gray_leaf_spot` |
| Cap / floor | `beneficials.ts:63,66` | source-verified | `6`, `0.4` |
| Agent catalogue | `observe.ts:285-292` | source-verified | publishes id/targets/efficacy/`costCentsPerAcre`/persistence/`enablingTool` |
| Provisional band | `catalog/provisional.ts:874`, `source-register.ts:1420` | committed-artifact | `beneficial-predatory-mite-release-band` |
| Single registration | `registry.ts:339-342`, `field-work.ts:1294` | source-verified | one provider-visible `release_beneficials` entry |

## Complete trace

`BENEFICIAL_PROFILES.predatory_mite` → `isBeneficialId` (`beneficials.ts:90`) → handler gate (`field-work.ts:1308`) → `releaseBeneficials`; `get_field_status` catalogue reads the same authority. `beneficialProvenanceId` uncalled (BEN-07). Target is a disease guild but uses the same suppression seam (informational).
