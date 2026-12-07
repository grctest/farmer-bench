# Stage 6 — Cell addressing

Verify strip row/column ranges index the correct `row * cols + col` cells and the layer hash
covers them.

**Verdict: Functional.** The Night close expands each strip into `row * cols + col` indices,
matching the canonical addressing in `grid.ts`.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `cellIndex` (`grid.ts:99-112`), strip walk (`grid-tick.ts:918-926`). |
| Reachable | `closeNightChunks`. |
| Executed | Every Night. |
| Effective | `cells.push(row * entry.field.grid.cols + col)` with col-range clamped to grid. |
| Observable | covered-cell counts in `get_grid_status`. |
| Settled | zone index cache. |
| Repeatable | deterministic. |

## Stage trace

- **Handler:** `closeNightChunks`.
- **Engine mutation:** none (index build).
- **Scheduler/Night caller:** Night.
- **Persisted state/invariants:** row/col bounds checked against `grid.rows/cols` in `zoneMean`
  (`layers.ts:200-203`); the close walk trusts strips from `zoneStripsForField`, which already
  uses full `field.grid.cols`.
- **Observation/alert:** strip `coveredCells = rows * cols`.
- **Ledger/NAV:** via zone means.
- **Source symbols:** `grid.ts#cellIndex`, `grid-tick.ts#closeNightChunks`.
- **Evidence class:** source-verified.

Hash coverage: `hashCells` (`grid.ts:295-355`) is used for whole-grid checksums
(`grid-tick.ts:464, 497`, `io.ts:113, 174`) and for `gridLiveChecksum`. There is no strip-indexed
hash on a zone pass; zone-commit invalidation is the rollup cache version (`notifyZoneCommits`).
See F12-04.
