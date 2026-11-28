# Stage 1 — Orientation

**Works (source-verified + runtime-probed).** `get_value_added_status` at seed 1 returned `profiles` for all nine lines with `capitalCents`, `capacityKgPerDay`, `labourMinutesPerKg`, `energyCentsPerKg`, `yieldRatio`, `shelfLifeDays`, `grade`, `inputProductId` and `salePriceCentsPerKg` (e.g. cheese 8500c/kg, 60-day shelf life; curing 3000c/kg, 90 days; canning 1200c/kg, 365 days). `build_processing_line`, `process_value_added_batch` and `sell_product` are in the dispatcher tool list. `lat.md/crops.md` documents raw lots → processing lines → yields.

**Broken / missing (finding F-03, LOW).** Graded lots are observable with `ageDays`, `shelfLifeDays` and `spoiled` (`src/farmbench/engine/observe-views.ts:3456-3477`), but there is no finished-lot read that reports `daysRemaining` for a `processed_*` output lot of an installed line. The agent must infer freshness from the batch clock indirectly.

**Fix.** Add a finished-lot slice derived from `valueAdded.batches` output lots with `daysRemaining = shelfLifeDays - ageDays` and `enablingTool: sell_product`.

Grounding: `lat.md/marketing-channels.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`.
