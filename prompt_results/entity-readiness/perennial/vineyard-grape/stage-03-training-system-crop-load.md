# Stage 3 — Training system and crop load

## Scope

Verify `TRAINING_SYSTEMS` and `TRAINING_SYSTEM_FACTORS`
(1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92) affect both yield and establishment cost;
that `thinFruit` accepts only a finite 0–100 `cropLoadPct` inside the 110–170
thinning window and at most once per year; and that a caller cannot set a crop
load that bypasses the overload penalty.

## Evidence matrix

| Check | Result | Evidence class | Source symbol |
|---|---|---|---|
| Four training systems published | pass | source-verified | `perennial-blocks.ts#TRAINING_SYSTEMS` (233-238) |
| Yield/cost factors match the prompt table | pass | source-verified | `perennial-blocks.ts#TRAINING_SYSTEM_FACTORS` (241-250) |
| Yield factor applied at harvest | pass | source-verified | `harvestBlock` lines 1008-1018 uses `TRAINING_SYSTEM_FACTORS[...].yieldFactor` |
| Cost factor applied to establishment cost | pass | source-verified | `perennialBlockValueCents` (278-292) |
| `thinFruit` rejects non-finite / <0 / >100 | pass | source-verified | `thinFruit` (565-606) lines 579-581 → `VALIDATION_ERROR` |
| `thinFruit` rejects outside 110–170 window | pass | source-verified | `thinFruit` line 582 `inWindow(clock.day, thinStartDay, thinEndDay)` → `PRECONDITION_FAILED` |
| `thinFruit` once per crop year | pass | source-verified | `thinFruit` lines 585-587 `block.lastThinYearIndex === clock.yearIndex` |
| Persisted load is the only input to the overload penalty | pass | source-verified | `perennialBlockFactor` lines 1487-1490 reads `block.cropLoadPct`; nothing else writes `cropLoadPct` (only `establishBlock` and `thinFruit` via `applyBlockWork`) |
| Caller cannot bypass the overload penalty | pass | source-verified | `thinFruit` rounding + 0–100 clamp; `cropLoadPct > target` multiplies `1 - min(0.25, (load-target)*0.005)` (line 1489) |
| Overload > 25% penalty is capped at 25% | pass | source-verified | `Math.min(0.25, …)` line 1489 (at 100 vs target 70 the penalty is 0.15) |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool/action + schema | `thin_perennial_fruit` (`tools/registry/perennial-blocks.ts:301-360`): `additionalProperties:false`, required `fieldId|field_id` and `cropLoadPct`; `cropLoadPct` typed `number`. |
| Registration | `perennialBlockToolEntries` order 146.8; alias `thin_perennial_fruit: [['fieldId','field_id'], ['cropLoadPct']]` in `tools/registry.ts:608`. |
| Availability predicate | phase `M/A/E`; no state predicate; owner-hour gate (`PERENNIAL_OWNER_HOURS.thin = 2`). |
| Handler | reads `fieldId` / `cropLoadPct` (`numberArg(..., NaN)`), gates owner hours, calls `thinFruit`, returns `careWindowData` + `chargePerennialHours(…,'thin')`. |
| Engine mutation | `thinFruit` → `applyBlockWork` (611-645): writes `lastThinYearIndex`, `lastThinDay`, `cropLoadPct = Math.round(cropLoadPct)` and posts `labor` debit / `cash` credit. |
| Scheduler / Night | None; synchronous. The thin window is a crop-year day window only. |
| Persisted state + invariants | `PerennialBlockState.cropLoadPct`, `lastThinYearIndex`; `invariants-extra.ts:584-596` bounds `cropLoadPct` to 0..100. |
| Observation / alert | `perennialBlockView` returns `cropLoadPct`, `targetCropLoadPct`, `thinWindowOpen`, `thinNextOpenDay`, `thinNextOpenYearIndex`, `thinDue`; `perennialBlockAlerts` emits `perennial:thin:<fieldId>` while `lastThinYearIndex !== yearIndex` (lines 1919-1939). |
| Ledger / NAV settlement | `applyBlockWork` posts `labor` debit / `cash` credit (lines 626-632); the cost does not change the block structure value (NAV stays at establishment cost net of wear). |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#thinFruit`, `#applyBlockWork`, `#TRAINING_SYSTEMS`, `#TRAINING_SYSTEM_FACTORS`; `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`. |
| Evidence class | source-verified |

## Crop-load arithmetic (source-verified)

At `targetCropLoadPct = 70`:

- load 70 → factor ×1.
- load 80 → `1 - min(0.25, 10×0.005) = 0.95`.
- load 100 → `1 - 0.15 = 0.85` (the 0.25 cap is never reached at a 70 target, so
  the extreme load tops out at a 15% quality drag).

## Verdict

**Fully functional** (source-verified).
