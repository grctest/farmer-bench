# Stage 1 - Orientation

Do observation and processing reads expose line yields, finished lots, grades
and shelf life?

## What works

- `get_value_added_status` (`src/farmbench/tools/registry/value-added-processing.ts:170`)
  is a read-only tool that reports owned lines with capacity, used-today kg and
  resale value; every batch with `ageDays`, `shelfLifeRemainingDays`,
  `spoilageSharePct`, packaging cost and expiry; the full `PROCESSING_LINES`
  profiles; and finished lots with the engine sale price, expected revenue and
  shelf-life remaining (`value-added-processing.ts:177-270`).
- Observation carries a compact value-added view: line count, batch count,
  in-flight and spoiled batches (`src/farmbench/engine/observe-alerts.ts:2188-2200`).
- Expiry alerts are emitted before the deadline with `enablingTool: sell_direct`
  and an Inbox settlement notice after the write-down with
  `enablingTool: dispose_expired_finished_good`
  (`value-added-processing.ts:1110-1140`).
- Production returns processed kg, cost lines and remaining capacity
  (`value-added-processing.ts:790-830`, `990-1015`).

## What is broken or missing

- **Observation only shows counts.** `valueAddedObservation`
  (`observe-alerts.ts:2189-2200`) has no per-lot shelf life, price or expiry; the
  agent must know to call `get_value_added_status`.
- **The pre-expiry alert points at `sell_direct`, not the actual product
  outlet.** Finished goods sell through `sell_product` (`src/farmbench/tools/registry/markets.ts:915-950`);
  `sell_direct` is an alternative. Minor but misleading.
- **No grade/quality readout for finished goods.** Non-flower finished goods are
  grade-blind at sale (`markets.ts:196-205`), and the status tool does not
  report a grade.

## How to fix

1. Add the soonest-expiring finished lot and its remaining days to
   `valueAddedObservation`.
2. Return `enablingTool: 'sell_product'` for the pre-expiry notice.
3. Publish the lot grade (or an explicit `gradeBlind: true`) for finished goods.
