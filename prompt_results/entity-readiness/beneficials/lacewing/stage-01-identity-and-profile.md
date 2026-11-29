# Stage 1 — Identity and profile (`lacewing`)

**Gate: pass with gaps BEN-03 (Low), BEN-01 (Low).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Profile: 0.3 efficacy, 2,200¢/acre, 35 days, two pests | `beneficials.ts#BENEFICIAL_PROFILES.lacewing` (33–40) | source-verified |
| Cap 6; `MIN_SUPPRESSION` private | `beneficials.ts:63, 66` | source-verified |
| Catalog discloses cost basis | `observe.ts` (300–307) | source-verified |

## Complete trace

`BENEFICIAL_PROFILES.lacewing` publishes `efficacy:0.3`, `costCentsPerAcre:2200`, `persistenceDays:35`, `targetPestIds:['soybean_aphid','corn_rootworm']`. `beneficialTargetsCrop` gates release on published guilds. The catalog (`observe.ts:300–307`) discloses `costCentsPerAcre`, efficacy, targets and persistence, so an agent can price correctly. **BEN-03 [Low]:** `MIN_SUPPRESSION = 0.4` is private (66) and absent from status. **BEN-01 [Low]:** price is per-acre; the `release_beneficials` tool description does not state the basis (though the catalog does). Evidence: source-verified; runtime not probed.
