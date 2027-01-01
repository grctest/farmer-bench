# Stage 07 — Rankability

## Promise

`delegatedReview` telemetry excludes a run for `UNVERIFIED_DELEGATED_WORK` when reviewed-bad or more-unreviewed-than-verified work exists.

## Observed

`src/farmbench/runner/rankability.ts#VERIFICATION_EXCLUSION_REASON` is `'UNVERIFIED_DELEGATED_WORK'`. `#verificationRankabilityConsequence` fails when `reviewedBad > 0` or `unreviewed > verified`; `#shouldExcludeFromRanking` and `#isRankable` read the canonical `record.delegatedReview` (falling back to legacy `verification`).

Probe:
```
{"excludedFromRanking":false,"reason":null}
{"excludedFromRanking":true,"reason":"UNVERIFIED_DELEGATED_WORK"}
{"excludedFromRanking":true,"reason":"UNVERIFIED_DELEGATED_WORK"}
isRankable verified true
isRankable bad false UNVERIFIED_DELEGATED_WORK
```

## Verdict

**Works.** Both failure modes exclude; verified/clean telemetry remains rankable.

## Fix

None.
