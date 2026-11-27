# Concurrent-rollback snapshot farmer — readiness audit index

Scope: one narrow integrity lens — **must a failing transactional batch under two contending provider sessions restore every mutable seam exactly, with no state/lock/cache leak across sessions?**

## Evidence convention

All claims are **source-verified** with exact file/symbol and live-caller chains. **No runtime probe was run**: `bun` is unavailable in this shell, so no `--seed 1` result is claimed. Findings cite source pairs instead.

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can learn about session limits, failing batches and the snapshot seams.
2. [Mutable seam coverage](02-mutable-seam-coverage.md) — what `snapshotSessionMutable`/`restoreSessionMutable` capture and restore.
3. [Monotonic counters](03-monotonic-counters.md) — failure counts, locked calls and the 3-strike lock.
4. [Grid and cache](04-grid-and-cache.md) — non-aliasing grid clone and rollup-cache clearing.
5. [Evidence](05-evidence.md) — equality proof standard and why no probe is claimed.

## Verdict

**Partially works, with a serious cross-session defect.** The in-memory seam list is comprehensive and deliberately monotonic for strikes; the grid is deep-cloned and the rollup cache cleared. But durable rollback is keyed to global row ids with no session ownership, so one session's rollback can delete another session's commits, and a failed batch returns `ok:true` envelopes for calls whose state was rolled back. `harnessErrors` is an uncaptured mutable seam.

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 High (cross-session `truncateRunAfter`), F2 High (phantom `ok:true` envelopes on rollback), F3 Medium (`harnessErrors` survives restore).

## Design grounding

Read: all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/runner-internals.md#Session snapshots and perturbation`, `#Concurrency and commit helpers`, `lat.md/engine-support.md#Zone commits and spatial health`, `lat.md/invariants.md#Invariant hub`.
