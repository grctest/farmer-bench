# Stage 6 - Report wiring

## Do `buildSeasonLeaderboard` / `writeSeasonReport` consult drift, rerun or replacement rules?

**Partially (source-verified).**

| Rule | buildSeasonLeaderboard | writeSeasonReport |
|---|---|---|
| Adapter drift | yes - `assertNoAdapterDrift` on provider/modelKey/promptTemplate/modelSettings/stance/inspection (reports.ts:261-263, 277-301) | no |
| Rule-change rerun | no | no |
| Errata register | no | no |
| Replacement-only | no | yes, if `options.attempts` supplied (`assertReplacementEvidence`, 598-600, 643-681) |

## Gaps

- `buildSeasonLeaderboard` does not check `rulesHash`/`scoringHash`/`catalogHash` drift, only the prompt/settings/stance/inspection identity. A season that changed the scoring policy mid-stream would merge into one board.
- `writeSeasonReport` skips replacement validation when `attempts` is omitted, which is the default signature.
- Neither function consults `requiresRerunForRuleChange` or `ERRATA_REGISTER`.

## What does check rerun

Only `scripts/release.ts#runReleaseWorkflow` through
`evaluateRuleChangeRerun` and the git-diff of `src/farmbench`.
