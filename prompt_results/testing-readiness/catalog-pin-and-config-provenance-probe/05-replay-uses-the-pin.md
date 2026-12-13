# Path 5: replay uses the pin

Objective 5 - replay reads the pinned catalog, not whatever is on disk later.

## Intended behaviour

`lat.md/cli-commands.md` (Replay, timeline, diff): replay is a read-only walk of
committed snapshots. `lat.md/provenance-integrity.md`: provenance ties catalog,
rules and engine build to one result, and readers re-derive rather than trust.

## Source evidence

- Replay resolves the run through `withSingleRun` (`src/farmbench/cli/with-single-run.ts:33-79`),
  which opens the store read-only and returns `runId`; `readRun` returns
  `meta.catalogHash` (`run-store.ts:362-395`).
- `runReplayResume` (`replay.ts:189-287`) then calls `loadCatalogBundle()` (221)
  and `createSession(..., { catalog, catalogHash: run.meta.catalogHash, state })`
  (222-232) without comparing the two.
- Plain `runReplay` (`replay.ts:321-385`) does the same at 345-356.
- `createSession` (`dispatcher.ts:389-490`) stores `catalogHash` on the
  `FarmRun` and builds systems from `catalogSystemOptions(catalog, 'realism_v1', runConfig)`
  - it never reads `FarmRun.catalogHash`.
- `--frames` (`runReplayFrames`, `replay.ts:47-118`) and `--diff`
  (`runReplayDiff`, 122-186) read only the store and never load a catalog, so
  they are pin-safe.
- `verify-run` (`src/farmbench/cli/commands/verify-run.ts:12-44`) loads the
  current catalog and passes `catalog.hash` to `verifyRunManifest`. It checks
  the manifest against *today's* catalog, not against the run's own pin
  (`run_meta.catalog_hash`), so a catalog change is reported as a verification
  failure of an intact run (**LOW-3**).

## Assessment

Replay **does not** use the pin. It uses the on-disk catalog and only labels the
session with the recorded hash. For `--frames`/`--diff` this is harmless; for
`--resume` (which re-executes ticks) it can produce a state that differs from
the pinned run, and the equality check that should catch that is itself broken
(see the sibling probe
`../crash-consistent-wal-replay-probe/05-interruption-and-replay-determinism.md`).
This is the same defect as **MED-1** in
[findings-and-fixes.md](findings-and-fixes.md).

Runtime not re-probed.
