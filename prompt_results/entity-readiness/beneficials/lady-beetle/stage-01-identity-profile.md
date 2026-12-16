# Stage 1 - Identity and profile

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES.lady_beetle`: name "Lady beetles", target `soybean_aphid`, efficacy 0.35, 1,800c/acre, 30 days | source-verified | pass |
| Reachable | `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` counts only active releases (`isActiveBeneficialRelease`) | source-verified | pass |
| Executed | `MIN_SUPPRESSION = 0.4` is exported and used in the suppression floor | source-verified | pass |
| Effective | `scout_field` publishes active releases (`activeBeneficialReleaseView`) | source-verified (symbol) | pass |
| Observable | Release view exposes id, targets, days remaining, settlement suppression | source-verified | pass |
| Settled | Profile values are tagged in `catalog/provisional.ts` and bound to `source-register.ts` | source-verified (doc) | pass |

**Verdict.** Pass.
