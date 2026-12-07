# Stage 5 — Dirty chunks

Drive `computeDirtyChunks`; are changed chunk ids sorted and complete so a delayed replay knows
what changed?

**Verdict: Functional at the codec level; the named helper is advisory.** `computeDirtyChunks`
is correct and returns ascending ids, but it has no live caller. Live dirty detection runs on
the 2-D `DirtyChunks` bitset maintained by the grid tick.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `computeDirtyChunks(prev, curr, chunkCells)` exported (`snapshot-delta.ts:21`). |
| Reachable | No production caller (grep over `src/farmbench` finds only the definition). |
| Executed | Not executed by any engine path. |
| Effective | Exact Float32 inequality; one changed cell dirties its chunk; ids ascending. |
| Observable | No agent surface. |
| Settled | Pure. |
| Repeatable | Deterministic. |

## Stage trace

- **Tool/schema:** none.
- **Registration/availability:** N/A (library helper).
- **Handler:** `computeDirtyChunks`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** the live substitute is `entry.dirty` (`DirtyChunks`,
  `grid.ts:212-280`), set on work/rain/hail (`grid-tick.ts:1191-1211`) and cleared at Night
  (`grid-tick.ts:985`).
- **Observation/alert:** `get_grid_status` exposes `dirtyBefore`/`dirtyClosed`
  (`registry/grid.ts:115-116`).
- **Ledger/NAV:** none.
- **Source symbols:** `snapshot-delta.ts#computeDirtyChunks`, `grid.ts#DirtyChunks`,
  `grid-tick.ts#encodeFieldDelta`.
- **Evidence class:** source-verified.

Dirty chunk ordering is nevertheless guaranteed on the live replay path: `DirtyChunks.dirtyList`
iterates chunk ids in ascending order (`grid.ts:258-264`) and `encodeDelta` re-sorts defensively
(`snapshot-delta.ts:53-55`). See F09-03 for the uncalled helper.
