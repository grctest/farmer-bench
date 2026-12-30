# 04 Failed-attempt handling

## Scope

Trace replacing a harness-failed attempt; does it become rankable or stay
excluded?

## Contract and live callers

- `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` (line 283) only
  replaces an archived `failed` attempt whose `failureClass === 'harness_error'`,
  preserves the original seed, and appends a `declared` replacement with
  `replacementOfRunId`.
- `src/farmbench/season/orchestration.ts:534-563` finds unreplaced harness
  failures after the first pass, creates a `:replacement` run id, starts it and
  re-settles its manifest.
- `src/farmbench/season/manager.ts#assertSeasonCloseable` (line 390) refuses to
  close a season whose harness failure has no started-or-finished same-seed
  replacement.
- `src/farmbench/runner/rankability.ts#requiresSameSeedReplacement` returns
  true only for `harness_error`; V2 (`gates.ts:977`) enforces it.

## Runtime probe (`--seed 1`)

`probes/probe-replace-harness-attempt.seed1.out`:

| Probe | Observed |
|---|---|
| plan one seed-1 attempt, start, fail `harness_error`, archive | close refused: `requires a started or finished same-seed replacement` |
| `replaceHarnessFailedAttempt` | original `replacedByRunId` set; replacement `status: declared`, `replacementOfRunId` set, same `seed` and same `baseSeed` |
| close before replacement starts | still refused |
| start + complete replacement on the same seed | `assertSeasonCloseable` succeeds (`completed: 1, failed: 1, replaced: 1`) |
| `isRankable` on the failed original | `false` (stays excluded) |
| `isRankable` on the completed replacement | `true` |
| replace a non-harness failure (`agent_failure`) | throws `Only an archived harness_error attempt can be replaced` |
| replace the same failure twice | throws `was already replaced` |

## Observed on a real fixed-seed season

`probes/probe-season-year.seed1.out`: the orchestrator created and ran a
`:replacement` for each harness failure; both the original and the replacement
failed with the same score-card schema error, so both stayed excluded
(`excludedFromRanking=True`, `simulatedDays=None`).

## What works

- A harness failure cannot enter ranking and cannot be closed without a
  same-seed replacement.
- A successful replacement is rankable; the failed original stays excluded.
- The replacement is recorded on the original (`replacedByRunId`) and carries
  `replacementOfRunId`, so the pairing is auditable.
- A replacement's own failure ends the chain (no infinite replacement); the V2
  gate still pins `replacementSeedSame`.

## What is broken or missing

- Nothing in the replacement logic itself. It is blocked in practice only by
  the P0 score-card schema defect (every attempt, original and replacement,
  fails before scoring).
- `replaceHarnessFailedAttempt` is exported on the ops surface
  (`src/farmbench/public/ops-season.ts`) but has no CLI/agent-facing way to
  force a replacement outside `orchestrateSeason`; that is acceptable for a
  benchmark harness, not an agent tool.

## Fixes

- No replacement-specific change required.
- Add a regression test that composes the real lifecycle: a harness failure
  whose replacement is a rankable `completed` manifest produces one ranked
  sample (not two) on the board.

## Evidence classes

`source-verified`, `runtime-probed`.

