# Stage 6 - Observation and alerts

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `scout_field`, beneficial alerts | source-verified | pass |
| Reachable | Field decision projection merges release view | source-verified | pass |
| Executed | `activeBeneficialReleaseView` reports id, target, days remaining, suppression | source-verified (shape) | pass |
| Effective | Two-target profile reports only the first target in the view | source-verified | Low finding |
| Observable | Next enabling tool named | source-verified | pass |

**Verdict.** Partial: multi-target disclosure is incomplete (BEN-W3).
