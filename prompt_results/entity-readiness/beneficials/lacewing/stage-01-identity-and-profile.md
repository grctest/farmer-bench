# Stage 1 — Identity and profile (`lacewing`)

**Verdict: Fully functional (source-verified).** The beneficial is a bounded, priced, registered profile; the profile is exposed to agents through the status catalogue.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `lacewing` profile present | `beneficials.ts:33-40#BENEFICIAL_PROFILES` | source-verified | id `lacewing`, name `Green lacewings`, efficacy `0.3`, `costCentsPerAcre 2200`, `persistenceDays 35`, targets `soybean_aphid`,`corn_rootworm` |
| Cap = 6 | `beneficials.ts:63#MAX_BENEFICIAL_RELEASES_PER_FIELD` | source-verified | exported `6` |
| Floor = 0.4 | `beneficials.ts:66#MIN_SUPPRESSION` | source-verified | module-private `0.4` |
| Agent-visible catalogue | `observe.ts:285-292` | source-verified | `beneficials[]` publishes id, name, targets, efficacy, `costCentsPerAcre`, persistence, `enablingTool: release_beneficials` |
| Provisional band | `catalog/provisional.ts:856-859`, `catalog/source-register.ts:1392-1403` | committed-artifact | `beneficial-lacewing-release-band` row exists |
| Only one registry entry | `tools/registry.ts:339-342`, `field-work.ts:1294-1296` | source-verified | single `release_beneficials` entry; provider-visible via `providerVisibleTools()` |

## Complete trace

`BENEFICIAL_PROFILES.lacewing` → `isBeneficialId` (`beneficials.ts:90`) admits the id at the handler seam (`field-work.ts:1308`) → `releaseBeneficials` reads the same profile (`beneficials.ts:131`). `get_field_status` catalogue (`observe.ts:285`) publishes the profile from the same authority. Work orders, scheduler/Night and ledger are not part of identity and are not claimed here.

**Noise note:** `beneficialProvenanceId` (`beneficials.ts:221-229`) has no callers (grep across `src/`); see BEN-07. The register rows are committed-artifact evidence, not proof that a tool surfaces them.
