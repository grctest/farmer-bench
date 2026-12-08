# Gate 2 — Immediate and stateful

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Action / failure | Immediate persisted effect | Evidence |
|---|---|---|
| Establish | Block record + `PERENNIAL-<fieldId>` structure, cash/labour debit | `establishBlock`; `blockStructureId` |
| Prune | `lastPruneYearIndex`, `lastPruneDay`, clears frost injury, labour debit | `perennial-blocks.ts:466`, `:536` |
| Thin | `cropLoadPct`, `lastThinYearIndex`, labour debit | `:515` |
| Missed prune | `perennialBlockFactor` ×0.85 at harvest | `:1286` |
| Overload | factor ×`(1 − min(0.25,(load−65)·0.005))` | `:1288` |
| Biennial | factor ×(1−0.18) when last > mean | `:1303` |
| Harvest | One `FRUIT-<fieldId>-<year>` lot, yield history row | `:883`, `:911`, `:947` |
| Skip harvest | No marker at skip time; a later harvest backfills a skipped marker (gap, NEW-03) | `backfillSkippedYears` `:928` (runs only inside `harvestBlock`) |
| Removal | Structure removed, salvage posted, disease history row | `:1236`, `:1225` |

All are persisted-state mutations except skip-harvest, which persists nothing until a later harvest. **Verdict: pass (source-verified) with the skip-harvest gap (NEW-03).**
