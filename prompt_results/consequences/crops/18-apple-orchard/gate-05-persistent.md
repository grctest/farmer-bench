# Gate 5 — Persistent

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| State | Survives | Evidence |
|---|---|---|
| Care stamps | `lastPruneYearIndex`, `lastThinYearIndex` | `:466`, `:515` |
| Yield history | ≤4 entries (`MAX_BLOCK_YIELD_HISTORY`) | `:233`, `:1300` |
| Skipped years | Skipped markers excluded from biennial mean | `:1301`, `:928` |
| Block age | From `establishedYearIndex` | `:1284` |
| Structure condition/resale | Nightly wear, salvage basis | `removeBlock:1213` |
| Unharvested status | No yield record for the year | `:873` |

Stamps roll year-over-year by comparison to `clock.yearIndex`, so they are not
reset by a year boundary. **Verdict: pass (source-verified).**
