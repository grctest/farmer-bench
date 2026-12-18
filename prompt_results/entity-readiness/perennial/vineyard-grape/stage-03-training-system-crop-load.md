# Stage 3 — Training system and crop load

Result: **partially functional** (source-verified). Training economics pass; a
paid thinning no-op remains (PG-05).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `TRAINING_SYSTEM_FACTORS` returned by `get_perennial_profiles` (`trainingSystems` rows) and `get_perennial_status` (`trainingSystemYieldFactor`/`CostFactor`); `thin_perennial_fruit` order 146.8, closed schema with `fieldId`/`field_id` and required `cropLoadPct`. | source-verified |
| Reachable | `isTrainingSystem` gate at establish; no per-system availability gate; owner-hour gate (`thin = 2`). | source-verified |
| Executed | `thinFruit` → `applyBlockWork` → one `labor`/`cash` posting and a block patch. | source-verified (dispatcher not probed) |
| Effective | `TRAINING_SYSTEM_FACTORS` feeds establishment cost (`costFactor`) and harvest quantity (`yieldFactor`); crop load feeds the overload penalty in `perennialBlockFactor`. | source-verified |
| Observable | `careWindowData` discloses expected window, `windowOpen`, `nextOpenDay`; status exposes current and target load. | source-verified |
| Settled/durable | Cash from ledger; block fields persisted; no lot minted by thinning. | source-verified |
| Repeatable | `lastThinYearIndex` gives one paid pass per year; a second call is refused. | source-verified |

## Complete trace

- **Training table.** `engine/perennial-blocks.ts#TRAINING_SYSTEM_FACTORS`
  (`:242-252`): `open_center 1/1`, `vertical_shoot 1.08/1.05`,
  `pergola 1.15/1.18`, `spur_pruned 0.96/0.92` (yield/cost). `establishBlock`
  uses `costFactor` through `perennialBlockValueCents` (`:279-292`, `:435`);
  `harvestBlock` uses `yieldFactor` (`:1005-1015`). Both are source-verified.
- **Thin handler.** `tools/registry/perennial-blocks.ts:296-357` reads
  `cropLoadPct` via `numberArg`, runs `perennialCapacityGate('thin')`, calls
  `thinFruit`, and attaches `careWindowData`. The `record_block_yield` route is
  separate and advisory-only.
- **Engine.** `engine/perennial-blocks.ts#thinFruit` (`:566-609`): field/block
  presence → profile → finite 0..100 validation → `inWindow(day, 110, 170)` →
  `lastThinYearIndex !== yearIndex` → cash ≥ `acres × 26,000` →
  `applyBlockWork` with `{lastThinYearIndex, lastThinDay,
  cropLoadPct: Math.round(cropLoadPct)}` and one `labor`/`cash` posting
  (`:612-645`). A caller cannot set a load outside 0..100 or bypass the overload
  term in `#perennialBlockFactor` (`:1484-1487`): `load > target` applies
  `1 − min(0.25, (load−target)×0.005)`, so grape at load 100 loses 0.15.
- **Windows.** `inWindow` (`:354-357`) handles the non-wrap 110–170 band directly.
- **Observation.** `perennialBlockView.targetCropLoadPct` lets an agent find the
  engine target; `get_perennial_profiles` lists training factors.
- **Invariants.** Block load bounded to 0..100 (invariants-extra `:537-538`).
- **Ledger/NAV.** One 26,000¢/ac debit per year; no lot minted; NAV structure
  unchanged by thinning.

## Defect

- **PG-05 (Medium):** thinning to the load the block already carries charges
  26,000¢/ac and consumes the once-per-year guard while changing nothing. At establishment `cropLoadPct = targetCropLoadPct = 70`; a
  `cropLoadPct=70` thin is a paid no-op. Fix in `#thinFruit`: reject
  `Math.round(cropLoadPct) === (block.cropLoadPct ?? profile.targetCropLoadPct)`
  with `NO_OP` before `applyBlockWork`, returning current load and target.

## Regressions

- Positive (not run): `thin_perennial_fruit cropLoadPct=100` on day 130 posts
  once, sets load 100, and the harvest factor carries the overload haircut.
- Negative (not run): `cropLoadPct=NaN`, `101`, day 60, or a second call the same
  year is refused with no cash/ledger change; `cropLoadPct=70` on a fresh block
  is refused as `NO_OP` after the fix.
