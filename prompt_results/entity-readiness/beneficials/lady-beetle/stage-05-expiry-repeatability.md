# Stage 5 - Expiry and repeatability

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `isActiveBeneficialRelease` checks same year and day within persistence | source-verified | pass |
| Reachable | Expired records do not consume the cap | source-verified | pass |
| Executed | Suppression uses the strongest active release | source-verified | pass |
| Effective | `Math.max(MIN_SUPPRESSION, 1 - efficacy)` floors (never caps) suppression | source-verified | pass |
| Observable | Days remaining in the release view | source-verified | pass |
| Repeatable | Release list persists across a tick and year | not re-probed / year-boundary window clamp is a Low caveat | partial |

**Verdict.** Partial: expiry is deterministic within a year; the year-boundary clamp edge case remains Low.
