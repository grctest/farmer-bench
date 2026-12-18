# Verification - crash-consistent WAL replay probe

## Runtime probes

No provider, no test suite. Two scratch scripts under `/tmp/opencode`, writing
only to fresh temp directories.

```sh
bun /tmp/opencode/probe55.ts
bun /tmp/opencode/probe55-resume.ts
```

`probe55.ts` used a real `createRun({seed:'1'})` state and a real
`openRunStore` file, then checked:

- same seed -> same opening hash;
- one phase committed twice -> day log 1, snapshot 1, ledger 1, transcript 2;
- manifest verify on match, wrong catalog, tampered state;
- semantic snapshot tamper -> `STATE_HASH_MISMATCH`;
- archive manifest verify, changed-file rejection, stale-manifest rejection;
- SIGKILL child inside a WAL transaction -> committed row survives, uncommitted
  row is discarded.

`probe55-resume.ts` compared four phases run continuously against two phases
committed to a store, reopened read-only, restored and finished. Both ended at
`a7083315...df94d`, day 2 morning, ticks 4.

## Source checks

- WAL + `synchronous = FULL` + busy timeout (`run-store.ts` 315-325).
- Phase commit is one transaction over day log, snapshot, transcript and grid
  (`commitPhaseImpl` 1274-1307).
- Snapshot/ledger/event dedupe (`snapshot-storage.ts` 62-107, 142-...);
  transcript insert (`run-store.ts` 1114-1136).
- Checkpoint/truncate watermarks (`run-store.ts` 1139-1220).
- Manifest verification (`run-manifest.ts` 107-165) and archive rebuild
  (`archive.ts` 139-160, 252-259).

## Not re-probed

- A real season process killed between Night passes (phase-granular design makes
  it equivalent to the resume probe).
- Concurrent-writer checkpoint busyness.
- `bun test`, coverage, golden tests, the `check` chain and benchmark scripts
  were not run.
