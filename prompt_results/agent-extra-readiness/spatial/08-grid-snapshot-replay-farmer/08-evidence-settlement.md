# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that persisted replay holds,
or was only the in-memory round-trip verified?

**Contract from docs.** `lat.md/spatial-realism.md#Grid truth` (`:23`): closed quality reaches
scoring through `gridQualityFactorFor`, so grid truth is score-bearing. `lat.md/persistence-formats.md#Grid snapshots`
(`:55-57`): `getGridStatus` exposes dirty chunk ids for replay/observability.
`lat.md/cli-commands.md#Replay, timeline, and diff` (`:37-43`): replay emits JSON artifacts and
`--resume --strict` gates exit status on stateHash equality.

## What works (source-verified)

- **Persisted replay is implemented and verifiable:** `commitPhase` →
  `persistGridSnapshots` → `readLatestGridSnapshots` → `restoreGridSnapshotsForReplay` /
  `createSession` → `gridLiveChecksum` / `stateHash` comparison is a complete chain
  (`grid-snapshots.ts:40-69,86-114,228-267`; `replay.ts:214-285,355-389`).
- **Operator evidence artifacts are observable:** `runReplay` emits `kind: 'run_replay'` with
  `gridStatus` and `gridReplay` (restored fields, checksum, `resumedMatches`); `runReplayResume`
  emits `kind: 'run_replay_resume'` with both state hashes and `equal`
  (`replay.ts:266-285,370-393`). `lat.md/web-client.md:636,660` shows a run-detail replay tab, but
  that reads recorded evidence only and "marks unpublished seams instead of claiming a restore"
  (`lat.md/web-client.md:918`).
- **Committed static evidence exists for the round-trip:**
  `tests/unit/engine/grid-tick-wiring.test.ts:783-836` (mid-season commit → resume → equal `stateHash`
  and `gridLiveChecksum` after 16 phases) and
  `tests/unit/engine/p1-spatial-realism.test.ts:618-637` (`commitPhase` → `gridSnapshotStatus` →
  `restoreGridSnapshotsForReplay` → checksum equality). These are committed-artifacts read, not
  executed.
- **Grid truth does change settlement:** `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor`
  (`:274`) feeds per-cell closed quality into NAV (`lat.md/state-model.md#State-level NAV helpers`),
  so an incorrect restore could change a score. The replay machinery is therefore load-bearing,
  not decorative.

## What is broken or missing for the agent

1. **Persisted replay is not agent-observable evidence.** None of the replay artifacts are exposed
   through `get_grid_status` or `buildObservation`; the agent sees snapshot id and FNV delta
   checksums, but neither the SHA-256 `record_hash`, `checksumV2`, `stateHash`, nor a boolean
   "replay matched". The persona cannot produce or consume the equality result through tools.
2. **Only the in-memory/short-horizon round-trip is verified in committed tests.** There is no
   committed 365-day `--seed 1` run that stops, replays from SQLite and compares the final
   `stateHash`; `lat.md/scripts-and-tooling.md:73` records that 1,460-tick golden replay shards were
   removed as impractically slow. Under the operator constraint this audit did **not** re-probe a
   fixed-seed dispatcher run, so "persisted replay holds for a full season" remains a static
   expectation rather than an observed result.
3. **Replay does not itself settle anything.** `runReplay`/`runReplayResume` are read-only
   (`withSingleRun(dir, { readonly: true }, ...)`) and never write a score or transcript; the
   persona's "settlement" is just a JSON equality report, and it exists only for an operator CLI
   caller.
4. **`readLatestGridSnapshots` fragility (stage 6) can make the evidence vacuous.** If the newest
   snapshot is gridless, `restoredFields` is `[]` and checksums compare trivially; the CLI currently
   reports no warning for an empty restore (`replay.ts:275-280`).

## Fix

- Publish a bounded `replay_evidence` tool/observation block: snapshot id, restored field count,
  SHA-256 `record_hash`, `checksumV2`, live checksum, `resumedStateHash`, `uninterruptedStateHash`
  and `equal`, with an explicit `restoredFields.length === 0` warning.
- Add a committed full-season (or nightly-cadence) `--seed 1` replay evidence artifact that stops
  and resumes from SQLite and pins the final `stateHash`, so the persona's guarantee is test-backed
  rather than inferred from 16-phase tests.
- Make `runReplayResume` fail (or flag) when `records.length === 0` but the run has a grid seam,
  so a vacuous replay cannot be mistaken for a passing fidelity check.

## Evidence

source-verified + committed-artifact; runtime-probed: none (fixed-seed probe skipped by operator).
