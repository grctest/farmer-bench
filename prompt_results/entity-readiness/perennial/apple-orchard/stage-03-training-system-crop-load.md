# Stage 3 — Training system and crop load

**Result: fully functional.** All gates pass. Evidence class: **source-verified** (no runtime probe).

Gate summary: Exposed pass · Reachable pass · Executed pass · Effective pass (both yield and establishment cost change) · Observable pass · Settled pass (paid thin) · Repeatable pass (once-per-year guard).

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | `establish_perennial_block` schema admits `trainingSystem`/`training_system`; `thin_perennial_fruit` (`tools/registry/perennial-blocks.ts:296-357`) order 146.8, `field_work`, `M/A/E`, closed schema requires `fieldId`/`field_id` and `cropLoadPct: number`, admits `dry_run` | source-verified | Handler reads `cropLoadPct` via `numberArg` |
| Registration / availability | Single entries in `perennialBlockToolEntries`; no state prereq; `M/A/E` | source-verified | — |
| Handler | `establish` handler validates `isTrainingSystem`; `thin` handler applies owner-hour gate then calls `thinFruit(state, fieldId, cropLoadPct, state.clock)`; success attaches `careWindowData` | source-verified | Rejection preserves `state` |
| Engine mutation | `establishBlock` stores `trainingSystem`; `thinFruit` (`:566-609`) validates finite 0–100 load, window, once/year, cash, then `applyBlockWork` | source-verified | Load rounded to integer before persist |
| Scheduler / Night caller | Synchronous; `PERENNIAL_OWNER_HOURS.thin = 2`; no work order | source-verified | — |
| Persisted state / invariants | `block.trainingSystem`, `block.cropLoadPct`, `block.lastThinYearIndex`, `lastThinDay`; invariants bound crop load 0..100 | source-verified | — |
| Observation / alert | `perennialBlockView.cropLoadPct`, `targetCropLoadPct`, `nextTool`; `perennial:thin:<fieldId>` alert with enabling `thin_perennial_fruit` | source-verified | — |
| Ledger / NAV settlement | `applyBlockWork` posts debit `labor`, credit `cash`, amount `max(1, round(acres × thinCostCentsPerAcre))` = 32,000¢/ac for apple; NAV structure cost factor applied at establishment | source-verified | One posting |
| Exact source symbols | `engine/perennial-blocks.ts#TRAINING_SYSTEMS`, `#TRAINING_SYSTEM_FACTORS`, `#thinFruit`, `#applyBlockWork`, `#perennialBlockFactor`; `tools/registry/perennial-blocks.ts#careWindowData` | source-verified | — |

## Complete trace

`TRAINING_SYSTEMS = ['open_center','vertical_shoot','pergola','spur_pruned']` and `TRAINING_SYSTEM_FACTORS` publish `{yieldFactor, costFactor}` of `{1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92}`. Both terms are live: `perennialBlockValueCents` uses `costFactor` at establishment (structure value and cash cost), and `harvestBlock` multiplies quantity by `yieldFactor` (line 1005–1015). Invalid systems are rejected by `isTrainingSystem` at the handler and by the invariant.

`thinFruit` checks, in order: field/block/profile present; `Number.isFinite(cropLoadPct) && cropLoadPct >= 0 && <= 100` (`VALIDATION_ERROR`); `inWindow(clock.day, 100, 160)` for apple (`PRECONDITION_FAILED`); `block.lastThinYearIndex !== clock.yearIndex` (`PRECONDITION_FAILED`); cash ≥ `max(1, round(acres × 32,000))`. On success it patches `{ lastThinYearIndex, lastThinDay, cropLoadPct: Math.round(cropLoadPct) }` through `applyBlockWork`, which posts one `labor`/`cash` ledger entry.

Overload cannot be bypassed: `perennialBlockFactor` (line 1484–1487) reads the persisted load and, whenever `load > profile.targetCropLoadPct (65)`, multiplies by `1 − min(0.25, (load − 65) × 0.005)`. A caller can only avoid the penalty by thinning to ≤65, which is the intended husbandry action; they cannot set a high load and suppress the penalty. A caller-supplied load never reaches settlement as a yield number — it is a persisted block field consumed by the engine factor.

## Failure / recovery

Out-of-window thin returns `PRECONDITION_FAILED` with `careWindowData.expectedWindow` and `nextOpenDay`; repeated thin in a year returns `PRECONDITION_FAILED`; non-finite or out-of-range load returns `VALIDATION_ERROR`; insufficient cash `INSUFFICIENT_FUNDS`; owner-hour cap `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day`. All are non-destructive and recoverable by correcting the day, load, year or capacity.
