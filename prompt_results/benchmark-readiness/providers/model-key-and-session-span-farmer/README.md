# Model-key and session-span farmer

Audit of provider/model identity keying, session-span vocabulary and resume identity at `src/farmbench/season`, `src/farmbench/providers`, `src/farmbench/persistence`, and `src/farmbench/validity`: do two providers serving the same model name stay separate, is session span part of identity, and does resume refuse a changed span?

Lens: `lat.md/scoring.md#Season orchestration`, `lat.md/season-workflows.md#Progress and resume`, `lat.md/providers.md#Session loop`, `#Fidelity and perturbation`, `lat.md/validity-evidence.md#Capabilities and disclosure`, `README.md`.

## Index

| Stage | Document |
| --- | --- |
| 1. Model identity | [01-model-identity.md](01-model-identity.md) |
| 2. Median aggregation | [02-median-aggregation.md](02-median-aggregation.md) |
| 3. Cost aggregation | [03-cost-aggregation.md](03-cost-aggregation.md) |
| 4. Session-span vocabulary | [04-session-span-vocabulary.md](04-session-span-vocabulary.md) |
| 5. Conversation boundaries | [05-conversation-boundaries.md](05-conversation-boundaries.md) |
| 6. Attempt identity | [06-attempt-identity.md](06-attempt-identity.md) |
| 7. Resume refusal | [07-resume-refusal.md](07-resume-refusal.md) |
| 8. Leaderboard grouping | [08-leaderboard-grouping.md](08-leaderboard-grouping.md) |
| 9. Job/server limits | [09-job-server-limits.md](09-job-server-limits.md) |
| 10. Evidence | [10-evidence.md](10-evidence.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Headline results

- `medianNavByModel`, `buildModelCostReports`, leaderboards and run directories all key on `provider + modelKey` (or safe-encoded segments); a probe with two providers sharing a model name kept medians and costs separate.
- Resume refuses a changed session span for every persisted manifest: `sessionSpanDays` is now part of `AttemptRunConfigIdentity` and `RUN_CONFIG_IDENTITY_FIELDS`, and the skip-on-missing-span branch is gone.
- V10 independent counting now keys by `provider + modelKey`, so two providers serving the same model name no longer merge into one ranked bucket.
- Final verdict: all findings from the original audit (M1, M2, L1) are implemented and verified; no finding remains partially implemented or deferred.

## Deliverable location

`prompt_results/benchmark-readiness/providers/model-key-and-session-span-farmer/`

