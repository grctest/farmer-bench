# Curing line - findings and fixes

Ranked Critical / High / Medium / Low. Each finding is source-verified unless labelled otherwise.

## CUR-01 - Raw lot quality is discarded at curing
- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:845-853`
- Why: the cured lot grade is `source.grade` only for flower lots; every meat/produce lot becomes `profile.grade` (`cured`). A premium graded carcass and a plain lot yield the same grade, so the raw lot's postharvest quality is not consequential.
- Fix: derive the finished grade from the source lot's persisted grade/storage quality (e.g. a `curedGradeFromLot(source, profile.grade)` helper), and persist the source grade on the batch.
- Positive regression: process a `prime` carcass and a `standard` carcass on the same line; assert the finished lot grades are ordered and differ.
- Negative regression: a caller-supplied `grade: 'prime'` arg on `process_value_added_batch` must not change the output grade (assert `ignoredArgs` contains `grade` and the stored grade equals the state-derived value).

## CUR-05 - Register price can sit below the booked output basis
- Severity: Medium (economic)
- Evidence: source-verified arithmetic, not runtime-probed
- Location: `src/farmbench/engine/value-added-processing.ts:128-151,734-773`
- Why: output is booked at `consumedValue + labour + energy`; sale is `3_000 c/kg * outputKg`. For a raw meat basis above ~1,610 c/kg the sale realises a loss on the batch even at full capacity.
- Fix: either calibrate `salePriceCentsPerKg` to the input basis band or cap the capitalised basis; add a status readout of expected margin.
- Positive regression: a raw lot at 1,200 c/kg, full 90 kg capacity, sold within shelf life, yields positive margin.
- Negative regression: a raw lot at 4,000 c/kg must surface a negative expected margin in `get_value_added_status` rather than silently booking a loss.

## CUR-02 - Finished output is fractional kilograms
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:734-735`
- Why: `outputKg = floor(consumedKg * yield * 1000)/1000` yields a three-decimal quantity, contradicting the "integer kilograms" premise.
- Fix: round to an integer kilogram (or document the fractional unit) and reject a zero after rounding.
- Positive regression: 90 kg input mints an integer output quantity.
- Negative regression: a tiny input that rounds to 0 kg returns `INVALID_QUANTITY` rather than a zero-quantity lot.

## CUR-03 - Packaging buys shelf life with no price signal
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:750-752,799-805`; schema `src/farmbench/tools/input-schema-fallbacks.ts:248`
- Why: `packaged=true` is reachable and adds 7 shelf-life days for 3 c/kg, but the sale price is flat, so packaging is pure cost with no modelled quality outcome.
- Fix: make the packaged batch carry a price or spoilage benefit, or document packaging as a shelf-life-only option.
- Positive regression: a packaged batch survives past the unpackaged shelf life.
- Negative regression: packaging cost is posted exactly once and appears in `get_value_added_status`.

## CUR-04 - Ambiguous cap rejection
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:555-557,695-697`
- Why: both the line cap and the batch cap return `RECORD_CAP_EXCEEDED`.
- Fix: return distinct codes (`LINE_CAP_EXCEEDED`, `BATCH_CAP_EXCEEDED`) or include the limit name in `data`.
- Positive regression: the 7th line build returns `LINE_CAP_EXCEEDED`.
- Negative regression: the 25th active batch returns `BATCH_CAP_EXCEEDED` without dropping an existing batch.

## CUR-06 - No duplicate-batch idempotency
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:619-915`
- Why: a retried call on a partially consumed lot mints a second batch; there is no idempotency key.
- Fix: accept an optional idempotency key and return the existing batch for a repeat.
- Positive regression: two identical calls with the same key produce one batch.
- Negative regression: two calls without a key on a fully consumed lot return `INVALID_QUANTITY`.
