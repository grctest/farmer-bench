# Stage 4 — Re-read

**Question.** Does the next read recompute the changed zone mean instead of returning the
stale value?

## What works (source-verified)

- After a bump, `cache.entries` is empty (`rollup-cache.ts#markRollupDirty:83`) and the key
  built by `zoneKeyFor` includes `v${cache.version}` (`:125-145`). A pre-bump entry can
  therefore never satisfy a post-bump lookup even if it survived.
- `cachedZoneMean` re-checks `hit.version === cache.version` (`:162`) before returning a
  hit; otherwise it recomputes with `zoneMean` and stores at the new version
  (`:166-169`). There is no stale-value path at the read site.
- `src/farmbench/runner/session-snapshot.ts:147` clears `session.gridWorld.rollupCache.entries`
  on batch rollback so a reverted raster cannot keep an old memo.
- The committed unit probe (not executed) asserts exactly this:
  `tests/unit/parallel-rollup-cache.test.ts:66-88` mutates the raster, bumps with
  `markRollupDirty`, and checks the re-read equals the fresh `zoneMean`.

## Gaps

- **No test drives tick → re-read through the public tool surface.** The tick-driven test
  in `tests/unit/parallel-rollup-cache.test.ts:121-164` interleaves `end_phase` calls between
  two sessions and checks hashes/checksums/bump independence, but never warms
  `cachedZoneMean`, asserts a bump after a dirty tick, or re-reads through
  `get_grid_status`. So this stage is structurally proven but not regression-locked
  end-to-end.
- **The agent cannot see the recomputed quality mean.** `get_grid_status` re-reads
  `zoneMoistureMm` (a moisture mean) and separately publishes `lod.fieldQDay` /
  `lod.qDayByZone` from `lastGridTickStats()` (`grid.ts:96,118-119`). That quality block is
  **not** the memoized mean, and it is process-global (see
  [08-evidence-settlement.md](08-evidence-settlement.md)); no tool shows the *old* value
  beside the new one. The e2e spec marks the missing "(was …)" delta as an accepted gap
  (`ux_playwright/specs/.../16-rollup-cache-coherence-farmer.e2e.ts:108-118`).
- The latent Night-delta gap in [03-dirty-tick.md](03-dirty-tick.md) means a quality layer
  added to the memo later would be stale after a Night zone-commit write.

## Fix

- Add a `seed 1` integration test: warm `cachedZoneMean` through `get_grid_status`, run a
  work/rain tick that dirties the field, assert `version`/`bumps` increased and the next
  `get_grid_status` zone mean equals a fresh `zoneMean` on the new raster; assert a NAV
  delta after Night close.
- Publish the previous and current zone mean (with the bump reason) in the field-status
  tool so the re-read is auditable by the agent, not just by a test.

**Evidence labels:** source-verified (`rollup-cache.ts:125-170`, `session-snapshot.ts:147`);
committed-artifact (`tests/unit/parallel-rollup-cache.test.ts:66-88`). Runtime not re-probed.
