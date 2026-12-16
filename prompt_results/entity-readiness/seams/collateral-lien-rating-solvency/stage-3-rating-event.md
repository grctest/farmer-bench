# Stage 3: Rating event

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Credit tools through `financeCreditToolEntries`; rating persisted in applications | `src/farmbench/tools/registry/finance-credit.ts` |
| Reachable | A credit product or default event | `src/farmbench/engine/credit.ts#applyCreditRatingEvent` (`:636`) |
| Executed | Rating recomputed from applications then the event applied | `credit.ts:636-659` |
| Effective | `recordLoanDefaultConsequences` applies one band down and a reputation hit | `credit.ts:665-680` |
| Observable | Rating marker readable by `get_credit_status` | `credit.ts:642-658` |
| Settled | Balanced reputation/rating writes, no cash mint | `lat.md/finance.md#Credit and debt` |
| Repeatable | One marker per prefix, replaced not duplicated | `credit.ts:646-656` |

## Trace and notes

- `applyRatingEvent` transitions from the persisted `creditRatingFromApplications`, never from a caller-provided rating (`credit.ts:634-643`).
- `recordLoanDefaultConsequences` is the cross-domain memory consumed by the next `request_credit`.

Findings: none.
