# Stages 7-8 - Commit gate and evidence

Lens: does a legacy or future store block a commit, and what does the evidence settle?

## Stage 7 - Commit gate

**Live commit chain.** `commitSessionPhase`
(`src/farmbench/runner/session-commit.ts:84-116`) -> `session.persistence.store.commitPhase`
(`:94`) -> `commitPhaseImpl` (`src/farmbench/persistence/run-store.ts:1179-`). `commitPhase` is
only reachable from a `RunStore` returned by `openRunStore`, which has already migrated a
writable store or asserted a read-only one (`run-store.ts:303-311`). A legacy store is
migrated before the session exists; a future store throws at open. There is no branch in
`commitPhaseImpl` that re-checks the version, but it cannot be reached with an unsupported one
through the API.

**Gap (SVM-05).** The raw `db` handle handed to tools (`dispatcher.ts:1466-1469`) is the only
way around the typed gate; no current tool writes through raw SQL.

**Verdict.** The commit gate holds by construction.

## Stage 8 - Evidence and settlement

**Evidence classes used.**

- source-verified: open/migrate/assert paths, backfills, watermark and row-hash gates, commit
  chain;
- committed-artifact: `tests/unit/persistence/run-store.test.ts:113`, `282-293`, `295-317`.

**What settles.**

- Forward-only, transactional, resumable migrations (`run-store.ts:821-856`).
- Future versions rejected on read-write and read-only (`:823-828`, `:859-872`).
- Read-only never migrates (`:305-307`; test `:295-317`).
- Watermark/row-hash feature gates are schema-driven (`snapshot-storage.ts:147-183`).
- Snapshot rows are re-hashed and invariant-checked on read (`:321-350`).
- The state `schemaVersion` gate rejects anything but 1 (`invariants.ts:122`, `215`).

**What does not settle.** Migration-table integrity (SVM-01), backfill trust (SVM-02),
historical row digests (SVM-03), migration test coverage (SVM-04), the raw handle (SVM-05) and
side-effect-free future rejection (SVM-06).

**Runtime not re-probed.** No season or store probe was run in this re-run; the fixed-seed
`--seed 1` evidence stage is answered from source and committed tests only.
