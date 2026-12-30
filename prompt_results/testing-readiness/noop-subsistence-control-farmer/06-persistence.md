# Persistence: snapshots, run store, manifest and archive

## Intent

- `lat.md/persistence.md#Run store` and `lat.md/persistence-formats.md#Persistence formats` define the phase snapshot cadence and the SQLite run store.
- `lat.md/architecture.md#Run lifecycle#Run persistence and archival` requires phase commits, manifest verification and archive roots.
- The prompt's control-area requirement 7 asks that snapshots, run store and archive close cleanly for the no-op.

## Source verification

- `src/farmbench/persistence/run-store.ts#openRunStore` (line 307) opens SQLite, applies forward migrations, and exposes `commitPhase`/`writeSnapshot`/`readLatestSnapshot`.
- `src/farmbench/runner/session-commit.ts#commitSessionPhase` (line 77) commits one snapshot at each `advanceSessionPhase` when `session.persistence` is supplied.
- `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` (line 109) invokes `commitSessionPhase`; `advanceInteractivePhase` (line 229) calls it twice on an evening→morning cascade, so the Night tick gets its own commit.
- `src/farmbench/persistence/archive.ts#writeRunArchiveManifest` (line 215) / `verifyRunArchiveManifest` (line 229) seal and re-verify the archive.
- **No-op driver gap**: `src/farmbench/cli/commands/run.ts#runRunCommand` only calls `persistScoredRun` for `driver === 'scripted_farm_year'` (lines 341–367). `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (line 35) creates its session without `SessionPersistence`, so a CLI no-op never writes a run store or archive.

## Runtime probe

### Direct session persistence (seed 1, 4 ticks / one day)

`bun /tmp/session-persist-probe.ts` wired a managed run store into `createSession` and advanced one day:

- ticks: 4
- snapshot count: **5**, at ticks **0, 1, 2, 3, 4** with phases **morning, afternoon, evening, night, morning**
- day-log count: **4**, phases `1:morning:0`, `1:afternoon:1`, `1:evening:2`, `1:night:3`

This is the phase-commit evidence for "no skipped tick": the Night tick is committed, not folded into the morning snapshot.

### Managed run / manifest / archive

`bun /tmp/persistence-probe.ts` created a managed run, committed phases, wrote the manifest and archive, closed the store, and reopened read-only:

- `commits: 3` (our direct store-level loop; the session wired path above commits all 4)
- `manifestOk: true`
- `archiveOk: true`
- `archiveRoot: c96d84eb191a11dfab62cfdd72664163a7c8ae946dad8e301887b75759425f45`
- snapshot count: 4; latest tick 4; latest hash matched the saved state

## Verdict

- Snapshots, run store, manifest and archive close cleanly when wired: **runtime-probed pass**.
- Default `farmbench run --seed 1` no-op control: **does not persist** (finding B-02). This is a control-harness gap, not a store failure.
