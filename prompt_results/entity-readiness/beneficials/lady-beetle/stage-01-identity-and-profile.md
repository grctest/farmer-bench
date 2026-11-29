# Stage 1 — Identity and profile (`lady_beetle`)

**Gate: pass with Low gap B-F3.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Profile: 0.35 efficacy, 1,800¢/acre, 30 days, soybean_aphid | `beneficials.ts#BENEFICIAL_PROFILES.lady_beetle` (25–32) | source-verified |
| Cap 6 | `beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` (63) | source-verified |
| `MIN_SUPPRESSION = 0.4` (private) | `beneficials.ts:66` | source-verified |
| Profile exposed to agent | `observe.ts` catalogues (300–307) | source-verified |

## Complete trace

`BENEFICIAL_PROFILES.lady_beetle` publishes `efficacy:0.35`, `costCentsPerAcre:1800`, `persistenceDays:30`, `targetPestIds:['soybean_aphid']`. `beneficialTargetsCrop` gates a release on published guilds for the crop (`beneficials.ts:304–311`). The agent sees target pests, efficacy, cost basis and persistence from `observe.ts#...` catalogues (300–307). **B-F3 [Low]:** `MIN_SUPPRESSION` is a module-private `const` (66) read at 287/367 only; an external verifier must restate the 0.4 literal. See `findings-and-fixes.md`. Evidence: source-verified; runtime not probed.
