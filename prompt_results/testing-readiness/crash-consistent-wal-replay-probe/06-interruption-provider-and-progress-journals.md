# IP-6: death during the provider-request and season-progress journals

## Interruption points

1. The model provider call is in flight (`inference_request` row written as
   `started`) or the process dies before its `finishInferenceRequest`.
2. The season orchestration appends a JSONL progress record and dies mid-write.

## What the design intends

`lat.md/persistence.md`: provider turns are retained evidence, capped by
`PROVIDER_TURN_RETENTION`. `lat.md/season-workflows.md` (Progress and resume):
the progress journal is the durable record `--resume` reads. The brief's theme
is a journal that is replayed exactly once after a crash.

## What the source does

Provider requests:

- `beginInferenceRequest` / `finishInferenceRequest`
  (`src/farmbench/persistence/run-store.ts:627-655`) write a row per attempt,
  with a status transition guarded by `status = 'started'` (643-651).
- `listIncompleteInferenceRequests` (723-746) reads started rows - but no
  non-test caller outside the persistence layer exists (grep over `src` finds
  only `run-store.ts`). On reopen the rows are evidence only; nothing
  reconciles or replays them.
- `recordProviderTurn` (657-689) inserts and prunes in one transaction;
  `recordProviderTurns` (691-721) prunes in a *second* transaction.

Season progress:

- `src/farmbench/season/progress.ts#appendSeasonProgress` (48-63) opens the
  file in append mode, writes one JSON line and fsyncs the file. It does not
  fsync the directory, and a crash can leave a partial trailing line.
- `readSeasonProgress` (66-104) parses every non-blank line and throws
  `SyntaxError('Invalid season progress JSON at line N')` on a partial line.
- `orchestrateSeason` calls `readResumableManifests` without a guard
  (`src/farmbench/season/orchestration.ts:204-211`), so `--resume` aborts
  instead of ignoring the torn tail.
- The progress record carries the terminal manifest; `readResumableManifests`
  (111-175) re-verifies `contentHash` and that `archivePath` exists, failing
  closed otherwise.

## Source-derived state changes

- A killed provider call leaves one `started` row and no `completed` row. It
  never changes `FarmState`: provider turns are telemetry, not replay input
  (the dispatcher rebuilds prompts from state).
- A killed progress append leaves either no record (benign - the attempt is
  re-run) or a torn final line (fatal for `--resume`).

## Rejection codes

- `SyntaxError` from `readSeasonProgress` - untyped, aborts the season resume.
- `TypeError('Invalid season progress record at line N')` for a shape mismatch.
- `TypeError('Resumable archive is missing for <runId>')` when a terminal
  record points at a missing archive.
- `finishInferenceRequest` throws `Error('inference request ... is missing or
  already finished')` if called twice (`run-store.ts:646-651`).

## Score effects

A torn progress line blocks the whole resume, so no score is produced for any
remaining attempt. A missing archive blocks reuse of that attempt only.

## Verdict

The provider journal is written but never replayed - evidence only. The season
progress journal is not torn-write tolerant: **MED-4**. The two-transaction
prune in `recordProviderTurns` is a minor inconsistency (not counted).

Runtime behavior not re-probed.
