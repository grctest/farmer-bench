# Findings and fixes: butter processing line

Evidence: source-verified. No runtime probe was run. These are the same shared line defects found in the cheese audit, confirmed for the butter profile.

## F-01 (High) Finished lot grade is the line's static grade

- Where: `src/farmbench/engine/value-added-processing.ts:1120-1125`.
- Why it matters: raw milk quality never reaches the butter grade; only flower lots inherit the source grade.
- Fix: derive the finished grade from the source lot's persisted grade/quality, capped by the line profile.
- Positive regression: a premium raw lot yields a premium finished grade.
- Negative regression: a degraded source cannot yield a better grade.

## F-02 (Medium) No idempotency key on batch processing

- Where: `value-added-processing.ts:887-1190`.
- Fix: accept a batch key and refuse a repeat with a persisted once key.
- Positive regression: a new key processes once.
- Negative regression: a repeated key consumes nothing.

## F-03 (Medium) `sell_product` has no lot selector

- Where: `src/farmbench/tools/registry/markets.ts#sell_product`.
- Fix: accept an optional `lotId`, default to the oldest sellable lot, and report the choice.
- Positive regression: the named lot sells.
- Negative regression: an unknown lot is refused without cash.

## F-04 (Medium) Postharvest quality does not reach the batch

- Where: `value-added-processing.ts:1120-1128`; `postharvest.ts:500`.
- Fix: carry the graded lot's grade and storage quality into the batch.
- Positive regression: a graded raw lot yields a matching finished grade.
- Negative regression: an expired graded lot stays refused.

## F-05 (Low) Ambiguous `UNKNOWN_ID`

- Where: `value-added-processing.ts:896-899`.
- Fix: split into `UNKNOWN_LINE` and `UNKNOWN_LOT`.
- Positive regression: a bad lot id names the lot.
- Negative regression: a bad line id names the line.
