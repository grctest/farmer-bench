# Stage 5 — Straw fate

`manage_harvest action=straw` (`M/A/E`) with `bale`/`chop`/`graze`.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | straw branch `src/farmbench/tools/registry/harvest-logistics.ts:91-109` |
| Reachable | Pass | source-verified | any known field |
| Executed | Pass | source-verified | `setStrawFate` writes `field.strawFate` `src/farmbench/engine/harvest-logistics.ts:207-224` |
| Effective | **Fail** | source-verified | repo-wide grep: `strawFate` is only written (`field-state.ts:55`) and echoed (`observe-views.ts:2037`); no residue/nutrient/erosion/bale/grazing caller |
| Observable | Pass | source-verified | `status` echoes strawFates |
| Settled/durable | Pass | source-verified | persisted on field |
| Repeatable | Pass | source-verified | idempotent overwrite |

## Trace

- Engine mutation: field record only.
- Scheduler/Night caller: **none**.
- Persisted state: `FieldState.strawFate`
  (`src/farmbench/engine/state/field-state.ts:55`).
- Residue path: `residueKgHaForHarvest`
  (`src/farmbench/engine/crop-completion.ts`) does not read `strawFate`.
- Ledger/NAV: none.
- Source symbols: `src/farmbench/engine/harvest-logistics.ts#setStrawFate`.

Stage verdict: **not functional** as residue/nutrient accounting — advisory seam
only (H2).
