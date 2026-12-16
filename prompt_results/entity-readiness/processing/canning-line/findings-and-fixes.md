# Findings and fixes: canning processing line

Evidence: source-verified. No runtime probe. Shared line defects confirmed for the canning profile.

## F-01 (High) Finished lot grade is the line's static grade

- Where: `src/farmbench/engine/value-added-processing.ts:1120-1125`.
- Fix: derive the finished grade from the source lot's persisted grade/quality, capped by the profile.
- Positive regression: a premium produce lot yields a premium finished grade.
- Negative regression: a degraded source cannot yield a better grade.

## F-02 (Medium) No idempotency key on batch processing

- Where: `value-added-processing.ts:887-1190`.
- Fix: accept a batch key and refuse repeats.
- Positive regression: a new key processes once.
- Negative regression: a repeated key consumes nothing.

## F-03 (Medium) `sell_product` has no lot selector

- Where: `src/farmbench/tools/registry/markets.ts#sell_product`.
- Fix: optional `lotId` with a disclosed default.
- Positive regression: the named lot sells.
- Negative regression: an unknown lot is refused.

## F-04 (Medium) Postharvest quality does not reach the batch

- Where: `value-added-processing.ts:1120-1128`; `postharvest.ts:500`.
- Fix: carry the graded lot's grade and storage quality into the batch.
- Positive regression: a graded lot yields a matching finished grade.
- Negative regression: an expired graded lot stays refused.

## F-05 (Low) Ambiguous `UNKNOWN_ID`

- Where: `value-added-processing.ts:896-899`.
- Fix: split into `UNKNOWN_LINE`/`UNKNOWN_LOT`.
- Positive regression: a bad lot id names the lot.
- Negative regression: a bad line id names the line.
