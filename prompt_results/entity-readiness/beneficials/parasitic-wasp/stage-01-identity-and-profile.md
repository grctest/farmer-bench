# Stage 1 — Identity and profile (`parasitic_wasp`)

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Profile present | `beneficials.ts:41-48#BENEFICIAL_PROFILES` | source-verified | `parasitic_wasp`, `Parasitic wasps`, efficacy `0.4`, `2600¢/acre`, `25` days, target `corn_rootworm` |
| Cap / floor | `beneficials.ts:63,66` | source-verified | `6`, `0.4` |
| Agent catalogue | `observe.ts:285-292` | source-verified | publishes id/targets/efficacy/`costCentsPerAcre`/persistence/`enablingTool` |
| Provisional band | `catalog/provisional.ts:865`, `source-register.ts:1406` | committed-artifact | `beneficial-parasitic-wasp-release-band` |
| Single registration | `registry.ts:339-342`, `field-work.ts:1294` | source-verified | one provider-visible `release_beneficials` entry |

## Complete trace

`BENEFICIAL_PROFILES.parasitic_wasp` → `isBeneficialId` (`beneficials.ts:90`) → handler gate (`field-work.ts:1308`) → `releaseBeneficials` (`beneficials.ts:131`); `get_field_status` catalogue reads the same authority. `beneficialProvenanceId` has no callers (BEN-07).
