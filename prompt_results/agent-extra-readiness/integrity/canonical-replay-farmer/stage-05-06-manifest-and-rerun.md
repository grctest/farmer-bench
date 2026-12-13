# Stages 5-6 - Manifest sealing and re-run probe

Lens: does `verifyRunManifest` actually verify the sealed artifact, and would two runs of the
same seed agree byte-for-byte?

## Stage 5 - Manifest sealing

**What the code does.** `src/farmbench/persistence/run-manifest.ts`:

- `writeRunManifest` records `runId`, `stateHash: canonicalHash(state)`, `catalogHash`,
  `createdAt`, and provenance (`run-manifest.ts:56-73`).
- `verifyRunManifest` first runs `assertStateInvariants(state)` and returns `false` on a
  `TypeError`/`PersistedDataError` (`:77-94`); then it shape-checks the decoded manifest
  (`isRunManifest`, `:27-48`), recomputes the hash, and requires `runId`, `stateHash`,
  `catalogHash` and the provenance fields to match (`:95-118`).
- Missing or unparsable manifest means `false`; permission/I/O errors propagate (`:119-140`).
- The archive manifest is verified by rebuilding it and comparing canonical hashes
  (`persistence/archive.ts:250-257`), and import verifies before rename (`:367-370`).

**Live caller.** `src/farmbench/cli/commands/verify-run.ts:37` after reading the run and checking
invariants; the manifest is written by scored runs (`cli/commands/run.ts:144-149`), seasons
(`season/attempt.ts:681-686`), performance profiles (`validity/performance.ts:556`) and
`archive-run` (`cli/commands/archive-run.ts:31`).

**Verdict.** Works: sealing is content-based, and verification includes domain validity.

**Gap (CR-04).** `createdAt: new Date().toISOString()` (`run-manifest.ts:64`) makes the
manifest file non-reproducible across two identical runs, although every sealed field is
reproducible.

## Stage 6 - Re-run probe (source-only)

**What is guaranteed by construction.** State hashing is pure over canonical bytes; systems are
deterministic given the seed; the snapshot write deduplicates on `(run_id, tick, state_hash)`
(`snapshot-storage.ts:79`); ledger and event rows are keyed by content ids. Two identical
scripted runs should therefore produce identical state hashes and identical snapshot payloads.

**What is not bit-identical.** `manifest.json` (`createdAt`), and the run-directory path itself
contains a wall-clock-created directory name (`persistence/run-directory.ts`). A byte-for-byte
manifest comparison across reruns would fail today.

**Runtime not re-probed.** No double run was executed in this re-run.
