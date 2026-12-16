# Stage 2 - Enrolment and eligibility

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `apply_certification` | source-verified | pass |
| Reachable | Enrolment gated by acres/crops/history and prior enrolment | source-verified | pass |
| Executed | `createCertificationApplication` records dated status once | source-verified | pass |
| Effective | Fee at 1,500c/acre | source-verified (shape) | pass |
| Observable | Rejection names the reason | source-verified | pass |
| Settled | Rejected application posts nothing | source-verified | pass |

**Verdict.** Partial: certified applications never expire (no `expiresAt` writer).
