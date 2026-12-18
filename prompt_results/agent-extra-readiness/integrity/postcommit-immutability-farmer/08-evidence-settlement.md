# Stage 8 — Evidence and settlement over a 365-day season

**Lens question:** over a full fixed-seed year, is every committed ledger posting and event fixed
after commit, or can post-commit mutation slip through silently or only be logged? What evidence
exists for the claim?

**Evidence label:** source-verified path trace. Per the operator brief this audit ran no season
simulation and no tests; the 365-day evidence below is a static trace of the scored season path,
not a probe. Where the prompt asks for a `--seed 1` dispatcher probe, this document cites the
file/symbol-level live-caller chain instead (the prompt allows either form).

## The 365-day path

1. **Attempt opens a managed run.** `src/farmbench/season/attempt.ts#executeAttempt` creates the
   run through `createManagedRun` with `snapshotMode: 'nightly'` and `snapshotRetention: 730`
   (lines 496–509). `createRun` writes the immutable `run_opening` row and the opening snapshot in
   one transaction (`run-store.ts:343–361`).
2. **Each provider day drives phases.** `runProviderDay` loops morning→afternoon→evening→night;
   every phase close goes through `advanceSessionPhase` → `commitSessionPhase` →
   `RunStore.commitPhase` (transaction), which appends a day log and transcript slice and, at
   night, a snapshot plus the new ledger/event rows (`run-store.ts:1275–1307`,
   `snapshot-storage.ts:62–230`).
3. **The horizon is 365 days.** `SEASON_HORIZON_DAYS` is 365 (`lat.md/season-workflows.md#Planning`)
   and the dispatcher clamps sleep and phase advancement to the attempt horizon
   (`dispatcher.ts:853–871`, `1397–1425`).
4. **Terminal evidence.** After the loop the attempt writes the exact terminal state with grid
   snapshots (`attempt.ts:739–743`), scores it once (`finishManagedRun`/`failManagedRun` →
   `scoreRunAtStop`, insert-once `run_score`), writes `manifest.json`, then `archive.json`
   (`attempt.ts:756–781`).
5. **Season seal.** `orchestrateSeason` writes the season manifest via the exclusive
   `writeSeasonManifest`; `sealManifestContentHashes` folds attempt content hashes into
   `archiveSeal` (`lat.md/season-workflows.md#Manifests and sealing`).

Two other "fixed-seed 365-day" artifacts do **not** exercise persistence:
`src/farmbench/runner/scripted.ts#runScriptedFarmYears` creates a session without a persistence
handle (`scripted.ts:198–205`), and the golden canary advances an in-memory run
(`lat.md/testing.md#Golden runs`). The scripted reference year therefore cannot provide
post-commit evidence; only a season attempt (or the CLI scored-run path) writes rows.

## What the trace establishes for a full season

- `state.ledger.postings` and `state.events` have no removal or in-place rewrite path in the engine
  (see stages 2 and 4), so the watermark equals the array length at every night commit and each row
  is compared exactly once, right after it is created.
- `persistLedgerAndEvents` runs inside the phase transaction, so a conflict aborts the phase
  rather than leaving a partial append.
- Ledger/event rows are never deleted: neither pruning (`pruneSnapshots`) nor rollback
  (`truncateRunAfter`) targets them.
- `run_opening` is written once and never updated or pruned, so the scoring baseline survives
  retention.
- The terminal archive roots the whole directory (state manifests, results, SQLite file), and
  season manifests seal attempt content hashes.

## What is missing or broken over the year

1. **The immutability guarantee is enforced only for the appended suffix** (F3). It holds for the
   current season because the engine never rewrites an old posting, but it is a convention, not a
   check: the two in-place posting rewriters (`withWeedOrderTags`, `withPostingFieldId`) would be
   invisible if their `beforeCount` were ever wrong.
2. **Tamper evidence has a null-hash bypass** (F1) and does not cover snapshot/row metadata columns
   (F4).
3. **The agent never sees an integrity verdict for committed rows** (F5); the dashboard integrity
   route does not call the row verifiers either.
4. **`replay --resume --until-day` cannot succeed** (F2), so the one public cross-check between a
   replayed year segment and the committed snapshots reports failure even on a perfect replay.
5. **Grid truth can be lost at the terminal snapshot** for human sessions (F7).
6. **No committed tamper-probe artifact exists** for this lens. Unit tests cover stale-hash
   rejection (`integrity.test.ts`, `p0-canonical-persistence.test.ts`,
   `migration-verification.test.ts`), but nothing records a `--seed 1` season-level probe of: edit
   one old posting below the watermark, re-commit, and show the outcome. Under the operator
   constraints this audit did not run one; the gap is recorded as F14.

## Verdict for the narrow lens

For the **agent tool surface**, the committed posting/event row cannot be rewritten: no tool
exposes it, the write path is insert-only with a conflict guard, and reads verify digests. For the
**full guarantee as documented** ("rejects any post-commit edit", "a changed row cannot match its
hash"), the implementation is incomplete: the guard is suffix-scoped, a null digest is trusted,
and metadata columns are unhashed. I therefore record the core as working and the guarantee as
partially enforced.

## Fix

- Close F1/F3/F4 first; they are the ones that turn the documented guarantee into an enforced one.
- Add a season-level integrity artifact: after a fixed-seed attempt, verify every snapshot and
  every normalized row, then publish counts and the archive root beside the reference year.
- Add a regression test (not run here) that rewrites a pre-watermark posting in memory, commits,
  and asserts a typed rejection; today it would pass silently.
- Fix F2 so the public replay verification can actually distinguish a good replay from drift.
