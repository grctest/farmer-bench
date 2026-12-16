# Stage 2 - Enrolment and eligibility

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `apply_certification` in `src/farmbench/tools/registry/certification.ts#certificationToolEntries` | source-verified | pass |
| Reachable | Enrolment refuses a transition that cannot finish in 365 days unless the caller explicitly confirms | source-verified | pass |
| Executed | `createCertificationApplication` persists `startedAt`, precomputed `certifiedAt`, optional `expiresAt`, suspension bounds | source-verified | pass |
| Effective | Fee is charged from enrolled acres at the catalog rate | source-verified (shape) | pass |
| Observable | Rejection names the transition impossibility and the transitional alternative | source-verified | pass |
| Settled | A rejected application posts nothing (guard precedence) | source-verified | pass |

**Verdict.** Partial: the multi-year refusal is correct, but a certified application has no `expiresAt` writer (renewal/expiry missing).
