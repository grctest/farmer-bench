# Stage 7 — Regrade opportunity

Check: Can the agent improve grade before sale, and does that improvement change realized price?

## What works
 Yes, through storage/drying tools, and the improved grade is consumed by settlement. `dryGrainLot` (`src/farmbench/engine/drying.ts:457-489`) re-prices quantity and moisture and writes `grade: grainGradeAfterDrying(...)` (`:476-482`); `grainGradeAfterDrying` (`src/farmbench/engine/crop-quality.ts:1836-1854`) promotes `high moisture` to `US No. 1` inside the crop safe band, else `US No. 2`/`US No. 3`. The public `store_grain`/`manage_storage` family applies this at `src/farmbench/tools/registry/storage.ts:707-724` and `:899-920`, and `estimateDrying` (`:1375-1380`) exposes the cost/shrink preview. Nightly aging can move grades down (`market-system.ts:101-139`, `crop-quality.ts:1198-1228`). Because `sell_spot` reads the *current* lot grade (`:551-553`) and `settledLotPriceCents` haircuts it (`:215`), a dry-down from `high moisture` (0.12) to `US No. 1` (0) changes the payable unit price by roughly 12% of the market quote, before quantity shrink and fees.

## What is broken or missing for an AI agent
 Drying's own fee and shrink are separate: `estimateDrying` reduces bushels (`:149-151`), and the elevator charges `elevatorScaleShrink`/`elevatorDryingFeeCents` again at sale (`markets-tool-sell-spot.ts:448-478`), so a regrade improvement can be partly offset. The observation publishes `projectedMoisturePct` (`observe-views.ts:670`) but no projected post-dry *price*, so the agent must compute the gain from the haircut table itself; no `--seed 1` cash comparison was executed in this audit.

## How to fix
 Add a `projectedSettlementCentsPerBu` field to the grain sale observation that runs the candidate grade through `qualityAdjustedPriceCents`, so dry-vs-sell and aged-vs-dry decisions are directly comparable.

## Evidence

Source-verified via the cited file/symbol pairs and live-caller chains. No runtime dispatcher probe was executed for this audit.
