# Stage 5 — Mutation probe

**Lens question:** attempt to rewrite a committed row through any public path and observe whether
it is rejected. This document enumerates the reachable paths statically and records which ones can
touch committed evidence.

**Evidence label:** source-verified. No runtime probe was run; the operator brief restricts this
run to static evidence, so the reachable path set is derived from the registry and the public
barrels instead of a live attempt.

## Contract

- [[lat.md/tools.md#Agent tools]]: tools are the sole mutation path for provider runs; a handler
  returns a replacement `FarmState` that the dispatcher commits after validation.
- [[lat.md/tool-domains.md#Dry run]]: a dry run executes the real handler on a `structuredClone`
  and returns the **original** state with a preview attached.
- [[lat.md/tools.md#Dispatcher sessions]]: calls apply independently; "There is no batch-level
  rollback path: [[src/farmbench/runner/session-snapshot.ts#restoreSessionMutable]] exists but is
  unused by the dispatcher."
- [[lat.md/design-decisions.md#Immutable state]]: any writer that mutates in place is a bug by
  construction.

## Paths examined

| Path | Entry point | Can it rewrite a committed posting/event? |
|---|---|---|
| Agent tool call | `invokeTool`/`invokeBatch` (`dispatcher.ts:944`, `1766`) | No. No registered tool accepts a posting id or event id as a mutation target; tools append through `postLedgerEntry`/event spreads. |
| Dry run | `withDryRun`/`invokeDryRun` (`tools/dry-run.ts`) | No. Runs on a clone; returns the original state. |
| Batch | `invokeBatch` | No rollback is performed; each call commits its own replacement state. |
| Store API | `RunStore.truncateRunAfter` (`run-store.ts:164–171`) | Deletes committed snapshots/day logs/transcripts, **not** ledger/event rows; accepts arbitrary ids. |
| Session rollback helper | `restoreSessionMutable` (`session-snapshot.ts:102–160`) | Would call `truncateRunAfter`; **no live caller**. |
| CLI archive | `archive-run` (`archive-run.ts`) | Rewrites `manifest.json` and `archive.json`; does not edit rows. |
| CLI import/export | `archive.ts#exportRunBundle/importRunBundle` | Import refuses an existing destination; export refuses to write inside the run directory. |
| Dashboard routes | `runs.ts`, `sessions/manager.ts` | Read-only for evidence; `finalize` writes one new snapshot. |
| Migrations | `migrate` (`run-store.ts:843–881`) | Backfills hash/metadata columns inside one forward transaction. |

## What works

1. **No agent-reachable mutation of committed rows exists.** Searching the tool registry for
   posting/event mutation verbs and for `context.db` writes returns nothing; the only tool that
   touches the database is `get_grid_status`, which performs reads.
2. The dispatcher validates replacement state before committing: `assertStateInvariants` and
   `assertNoCatalogReferences` (`dispatcher.ts:1618–1640`). A handler cannot slip an invalid
   journal into state.
3. `dry_run` really is isolated: `invokeDryRun` clones state and args and returns the original
   state (`lat.md/tool-domains.md#Dry run`).
4. `invokeBatch` does not roll back earlier successful calls, so a later failure cannot delete a
   committed row.
5. `importRunBundle` extracts to staging, verifies every entry hash and the manifest, and only then
   renames into a non-existent destination (`archive.ts:331–378`).

## What is broken or missing

1. **`truncateRunAfter` is a public, unvalidated destructive API.** It is on the `RunStore`
   interface (`run-store.ts:164–171`) exported through
   `src/farmbench/public/persistence.ts` (`openRunStore`, `RunStore`). `truncateRunAfterImpl`
   (`run-store.ts:1173–1220`) deletes every day log, snapshot, transcript, task and memory row
   with `id > checkpoint` for caller-supplied integers and resets watermarks to 0, with no token,
   authorization or monotonicity check. A caller passing zeros erases all snapshots while leaving
   ledger/event rows. (Finding F11.)
2. **The rollback seam is dead but still paid for.** `invokeBatch` calls
   `snapshotSessionMutable(session)` on every batch (`dispatcher.ts:1799`), which deep-clones the
   entire grid store (`session-snapshot.ts:38–63`, `90`) and runs a DB checkpoint query, yet the
   snapshot is only used for `run`, phase and idempotency reads; `restoreSessionMutable` is
   exported at `dispatcher.ts:106–110` with no caller anywhere in `src/` or `scripts/`.
   (Finding F9.)
3. **If the rollback seam were wired, it would mix branch evidence.** Restore truncates
   snapshots/day logs/transcripts but deliberately leaves ledger/event rows retained
   (`run-store.ts:1173–1220`). A replayed branch can therefore read postings from the abandoned
   branch through `readLedgerEvidence`, and a divergent posting id hits the `changed after commit`
   guard. (Finding F9.)
4. **Run seals are rewritable.** `archive-run` (`archive-run.ts:31–32`) calls `writeRunManifest`
   and `writeRunArchiveManifest`, both of which use replace-on-rename `writeFileAtomic`
   (`run-manifest.ts:100–103`, `archive.ts:214–224`), unlike the exclusive season manifest
   (`season/manifests.ts:184–230`). Re-running it after a store edit re-seals the tampered tree.
   (Finding F10.)

## Fix

- Require a checkpoint token minted by `checkpointRun` on the same store handle for
  `truncateRunAfter`, validate `0 <= id <= current max`, and keep it off the public barrel.
- Delete `restoreSessionMutable` and the per-batch `snapshotSessionMutable` clone, or finish the
  rollback with branch-aware ledger handling (see F9).
- Make `archive-run` refuse to replace an existing archive whose root differs, or gate a re-seal
  behind an explicit `--reseal` flag that prints old and new roots.
