# Persistence

`lat.md/persistence.md` and `lat.md/persistence-formats.md` describe hash-chained SQLite snapshots, sealed manifests, archives and clean close; `lat.md/architecture.md#Run lifecycle` says `openRunStore` commits phases and `scoreFarmRun`/`writeRunArchiveManifest` close out a run.

## Intent and traced reality

| Symbol | Location |
|---|---|
| `openRunStore` / `RunStore` | `src/farmbench/persistence/run-store.ts:261`, `:112` |
| `commitPhase` | `src/farmbench/persistence/run-store.ts:121`, implementation `:488` / `:1128` |
| `scoreRunAtStop` / `readRunScore` | `src/farmbench/persistence/run-store.ts:117-118` |
| `close()` | `src/farmbench/persistence/run-store.ts:224`, implementation `:791` |
| `readSnapshotStates` (commit order, ascending) | `src/farmbench/persistence/run-store.ts:573-585` |
| `readLatestSnapshot` | `src/farmbench/persistence/run-store.ts:565` |
| `writeRunArchiveManifest` / `verifyRunArchiveManifest` | `src/farmbench/persistence/archive.ts:205`, `:219` |

The shipped no-op CLI driver `runDispatcherNoopYears` (`src/farmbench/runner/dispatcher-scripted.ts:36`) creates a session without a `RunStore` and never writes an archive; the root `README.md:33` explicitly says the no-op `run` command does not create a scored run archive. So persistence is **not exercised by the no-op CLI path** — this was confirmed by the probes, which used in-memory sessions.

## Observed results (manual persistence probe, seed 1)

The probe committed 8 real `endPhase` states into a temporary SQLite store, closed it, reopened it read-only, then built and verified an archive of the run directory:

- Write phase: 9 snapshots (opening + 8 commits), 8 day logs, `scoreRunAtStop` returned `outcome: 'completed'`; final in-memory hash `2cbe1fcb54e3c9e43581e3ae45760f6588a9485defd8c756c8a04794bdd9c8bd`.
- Reopen read-only: `runIds: ['noop-seed1-probe']`, `readLatestSnapshot` returned `clock {day:3, phase:'morning', ticks:8, yearIndex:0}`, stored score `{outcome:'completed', profitCents:-25462}`. Clean reopen and close, no lock or migration error.
- Archive: 1 entry (`run.sqlite`), root hash `67eb1cbfabdf280080410db67ebb63232737d1c35838ed467aa4af9e2b3e9780`, `verifyRunArchiveManifest → true`.

A usage nuance: `readSnapshotStates(runId, {limit:1})` returns the **oldest** snapshot (`tick: 0`) because the query orders by ascending row id (`run-store.ts:577`); callers wanting the newest must use `readLatestSnapshot` or page to the end. This is intended ("in commit order for replay", `:572`) but easy to misread.

## Classification: **Guarded** (manual) / **not exercised** (CLI no-op)

Snapshots, the run store and the archive all close, reopen and verify cleanly when driven explicitly. The no-op CLI control itself skips persistence entirely, so it cannot detect a run-store or archive regression; a full 1460-phase no-op commit-to-archive cycle is not covered by any shipped driver probe in this lens.
