# Findings and fixes: cheese processing line

Evidence: source-verified. No runtime probe was run.

## F-01 (High) Finished lot grade is the line's static grade, not source quality

- Where: `src/farmbench/engine/value-added-processing.ts:1120-1125`.
- Why it matters: a high-quality or poor raw milk lot produces the same `artisan` grade; only flower lots carry the source grade.
- Fix: derive the finished grade from the source lot's persisted grade/quality (capped by the line profile), keeping the flower special case.
- Positive regression: a premium raw lot yields a premium finished grade.
- Negative regression: a degraded source cannot yield a better grade than it came from.

## F-02 (Medium) No idempotency key on batch processing

- Where: `value-added-processing.ts#processValueAddedBatch` (`:887-1190`).
- Why it matters: a retried call processes and mints a second batch/lot from the same intent.
- Fix: accept a caller batch key and refuse a repeat (persisted once key on the batch record).
- Positive regression: a new key processes once.
- Negative regression: a repeated key returns the existing batch and consumes nothing.

## F-03 (Medium) `sell_product` has no lot selector

- Where: `src/farmbench/tools/registry/markets.ts#sell_product`.
- Why it matters: with several finished lots (different ages) the agent cannot pick the one it means.
- Fix: add an optional `lotId` and default to the oldest sellable lot with an explicit readout.
- Positive regression: the named lot is sold.
- Negative regression: an unknown lot returns `UNKNOWN_LOT` without cash.

## F-04 (Medium) Postharvest quality does not reach the batch

- Where: `value-added-processing.ts:1120-1128`; `src/farmbench/engine/postharvest.ts#processHarvestLot` (`:500`).
- Fix: carry the graded lot's grade/storage quality into the batch and finished lot.
- Positive regression: a wash/pack graded lot yields a matching finished grade.
- Negative regression: an expired graded lot is still refused (`EXPIRED_PRODUCT`).

## F-05 (Low) Ambiguous `UNKNOWN_ID`

- Where: `value-added-processing.ts:896-899`.
- Fix: return `UNKNOWN_LINE` versus `UNKNOWN_LOT`.
- Positive regression: a bad lot id names the lot.
- Negative regression: a bad line id names the line.
