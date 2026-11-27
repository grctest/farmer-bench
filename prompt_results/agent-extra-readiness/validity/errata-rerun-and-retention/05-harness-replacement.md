# Stage 5 — Harness replacement

Intent: replace a real archived `harness_error` attempt; is the original seed/evidence retained?

## Source trace (source-verified)

`src/farmbench/season/manager.ts#replaceHarnessFailedAttempt:236-294`:
- rejects unless `status === 'failed'` and `failureClass === 'harness_error'` (`:243-251`),
- requires an archived transcript (`archivePath !== undefined`, `:252-256`),
- rejects already-replaced or duplicate replacement ids (`:257-270`),
- marks the original `replacedByRunId` (`:271`) and appends a replacement attempt that copies `seasonId`, `modelKey`, `seed`, `baseSeed`, `seedIndex`, `runNumber`, sets `status:'declared'`, `replacementOfRunId` (`:273-289`).

So the policy is enforced and the original seed/evidence are retained.

## Caller chain (source-verified)
`replaceHarnessFailedAttempt` is re-exported by `src/farmbench/public/ops-season.ts:47`. Repo grep shows **no** other caller: no dispatcher tool, no CLI command (`src/farmbench/season/cli.ts` has no `replace` reference), no release step.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Non-harness rejected | source-verified | `manager.ts:244-250` (and probe in stage 4 on the policy helper). |
| Seed/evidence retained | source-verified | `manager.ts:271-289` copies seed fields and links back. |
| Reachable via public season API | source-verified | `ops-season.ts:47` export. |
| Reachable via public tool surface | source-verified (negative) | no dispatcher/CLI caller. |

## Verdict
Functional as a library API; **not reachable by an agent through tools**. There is no observable rejection code at the tool boundary and no report listing replacements.

## Fix
Add a `replace_failed_attempt` dispatcher tool backed by this function, returning specific codes (`NOT_HARNESS_ERROR`, `NOT_ARCHIVED`, `ALREADY_REPLACED`) and emit a `replacements` section in `season/reports.ts#buildSeasonReport`.

**Regression scenarios.** Positive: archived harness_error + same-seed replacement → original retained, new attempt declared. Negative: provider_failure → `NOT_HARNESS_ERROR`, no state mutation.
