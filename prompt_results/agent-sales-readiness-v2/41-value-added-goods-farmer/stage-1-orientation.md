# Stage 1: Orientation

Do observation and processing reads expose line yields, finished lots, grades and shelf life?

## Design intent

lat.md/crops: raw lots feed processing lines; lat.md/compliance-trade#Food safety: shelf life and spoilage rejection.

## Source-verified evidence

- Processing read tools are registered in `src/farmbench/tools/registry/value-added-processing.ts`; the postharvest observation slice reports `processedKgToday` and `enablingTool: sell_direct` (`src/farmbench/engine/observe-views.ts:3382-3422`).
- Finished lots and batch shelf life live in `state.extendedSystems.valueAdded.batches` (`src/farmbench/engine/value-added-processing.ts:824-895`); `sell_product` is the public sale tool (`src/farmbench/tools/registry/markets.ts:654`).
- No read tool projects days-to-expiry per finished lot; the agent must infer it from `producedDay + shelfLifeDays` and the current clock.

## Verdict

PARTIAL — lots and grades are visible; shelf-life headroom is not surfaced as a read field.

## Finding (LOW)

Observation does not expose remaining shelf-life days for finished lots, so an agent cannot plan an in-date sale from the read surface alone.

**Evidence:** observe-views.ts:3382-3422; value-added-processing.ts:824-836

**Fix:** Add a `finishedLots` slice with `lotId`, `productId`, `qualityGrade`, `shelfLifeDays`, `daysRemaining` derived from `clock` and `batch.producedDay`.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
