# 06 — Grid snapshots and delta replay

**Docs:** `lat.md/persistence.md#Extended state and grid snapshots`, `lat.md/spatial-realism.md#Snapshots`. **Source:** `persistence/grid-snapshots.ts` (snapshot/delta/restore seams, `getGridStatus` at `:156`), `engine/spatial/grid.ts#DirtyChunks`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Grid snapshot writes | present in `grid-snapshots.ts` | guarded |
| Deltas replay exactly | dirty-chunk snapshot/restore (`session-snapshot.ts:38-52`) | guarded |
| NAV / scoring within ruleset | single `scoreFarmRun` authority | guarded |
| Cross-ruleset comparison | never mixed: config enforces ruleset-scoped detail | guarded |

## Verdict

**REACHABLE.** Snapshot/delta seams present and consistent with committed docs (`A`). An actual replay-vs-hash comparison was not executed (no `bun`).
