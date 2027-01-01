# 6. Archive

## Contract
`runArchiveRun` refuses a running or unscored run and writes the state/archive manifests (`lat.md/cli-commands.md`, `lat.md/cli-and-operations.md#Archive and verification commands`).

## Evidence
- Command: `archive-run /tmp/fb-cli/run` → exit 0, `kind: archive_run`, `entries: 2`, `rootHash: 2ab4b8e2...`.
- Code: `src/farmbench/cli/commands/archive-run.ts#runArchiveRun` opens read-only via `withSingleRun`, refuses `run.meta.status === 'running'` or `store.readRunScore(runId) === null` with `Only score-finalized runs can be archived.` and exit 1, then calls `writeRunManifest` and `writeRunArchiveManifest`.
- Read-only guard: a missing directory exits 1 with `No run found.` and does not create a DB.

## What works
- Refuses unfinished/unscored runs, writes manifests, prints entries/rootHash.

## Gaps
- Archive writes happen while the store handle is opened read-only; only the DB is read-only and the manifest files are written directly. This is intended, but an operator could run two archives concurrently — the archive manifest write is atomic (per persistence docs).

## Fix
- None.

