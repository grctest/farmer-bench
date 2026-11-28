# Concurrent-rollback snapshot — readiness audit index

Scope: **a failing transactional batch under two contending provider sessions must restore every mutable seam exactly**, with failure state, locks and cached spatial data surviving rollback honestly.

## Evidence convention (re-audit 2026-11-28)

- **[source-verified]** — direct read of current `src/`, with live-caller chain.
- **[runtime-probed]** — Node 26 `--experimental-strip-types` helper probe; none used here (full dispatcher batch needs `bun`).
- **[committed-artifact]** — `git blame`/commit id for a gap that was closed.
- No full 365-day dispatcher run: `bun` unavailable; no end-to-end transcript claimed.

## Stage documents

1. [Orientation](01-orientation.md) — limits, failing-batch risk and snapshot seams before calls.
2. [Mutable seam coverage](02-mutable-seam-coverage.md) — `snapshotSessionMutable`/`restoreSessionMutable` fields.
3. [Monotonic counters](03-monotonic-counters.md) — failure counts and locked calls survive restore.
4. [Grid and cache](04-grid-and-cache.md) — deep clone and rollup-cache clearing.
5. [Evidence](05-evidence.md) — final verdict.
6. [Findings and fixes](findings-and-fixes.md) — severity-ranked, with now-fixed items.

## Verdict

**Mostly functional in memory, unsound at the durable-store boundary.** The snapshot covers identity, rounds, reflection, counters, idempotency, transcript lengths, grid store, cache and checkpoint, and the three-strike lock is deliberately monotonic. The originally reported "ok:true envelopes after rollback" gap is **now fixed** (`d65e9624`). Four gaps remain: the store rollback is run-scoped so one session can delete another's durable commits, `harnessErrors` is an unrestored seam, the agent cannot see batch/session limits, and invariants are not re-checked at the rollback boundary.

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/runner-internals.md#Session snapshots and perturbation`, `#Concurrency and commit helpers`, `lat.md/engine-support.md#Zone commits and spatial health`, `lat.md/invariants.md#Invariant hub`.
