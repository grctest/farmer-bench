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
- Re-verified: `src/farmbench/engine/value-added-processing.ts:844-850`; caller grade echoed at `src/farmbench/tools/registry/value-added-processing.ts:133-138` (source-verified).

## CUR-05 (Medium -> Low) - Register price can sit below the booked output basis
- Severity: Medium -> **Low** (re-graded: the arithmetic threshold is not reachable at current catalog prices; kept as guard arithmetic)
- Evidence: source-verified arithmetic, not runtime-probed
- Location: `src/farmbench/engine/value-added-processing.ts:128-151,734-773`
- Why: output is booked at `consumedValue + labour + energy`; sale is `3_000 c/kg * outputKg`. For a raw meat basis above ~1,610 c/kg the sale realises a loss on the batch even at full capacity.
- Re-verified: `src/farmbench/engine/value-added-processing.ts:128-151`, `:734-773` (source-verified). Break-even is `0.72 × 3_000 − (22 × 25/60 + 540) ≈ 1,611 ¢/kg` raw. The highest catalog meat product is `graded-carcass` at 210 ¢/lb ≈ 463 ¢/kg (`src/farmbench/catalog/data/products/livestock.json:162-177`), and per-head lots (`cull-cow`, `beef-calf`, `spent-hens`) cannot pass the kg gate at all (`rawLotQuantityKg` has no `head` unit, `:257-261`, `:641-643`). So the loss case is not reachable in the fixed setup; the arithmetic guard is still correct.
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
- Re-verified: `src/farmbench/engine/value-added-processing.ts:734-735`; fractional kg is explicitly allowed at `src/farmbench/engine/markets.ts:1059-1066` and documented at `lat.md/crop-operations.md:96`, so this is premise drift, not a code defect (source-verified).

## CUR-03 - Packaging buys shelf life with no price signal
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:750-752,799-805`; schema `src/farmbench/tools/input-schema-fallbacks.ts:248`
- Why: `packaged=true` is reachable and adds 7 shelf-life days for 3 c/kg, but the sale price is flat, so packaging is pure cost with no modelled quality outcome.
- Fix: make the packaged batch carry a price or spoilage benefit, or document packaging as a shelf-life-only option.
- Positive regression: a packaged batch survives past the unpackaged shelf life.
- Negative regression: packaging cost is posted exactly once and appears in `get_value_added_status`.
- Re-verified: `src/farmbench/engine/value-added-processing.ts:296`, `:750-752`, `:799-805`; `src/farmbench/tools/input-schema-fallbacks.ts:245-250`, `:1038`; `src/farmbench/tools/registry/value-added-processing.ts:115` (source-verified).

## CUR-04 - Ambiguous cap rejection
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:555-557,695-697`
- Why: both the line cap and the batch cap return `RECORD_CAP_EXCEEDED`.
- Fix: return distinct codes (`LINE_CAP_EXCEEDED`, `BATCH_CAP_EXCEEDED`) or include the limit name in `data`.
- Positive regression: the 7th line build returns `LINE_CAP_EXCEEDED`.
- Negative regression: the 25th active batch returns `BATCH_CAP_EXCEEDED` without dropping an existing batch.
- Re-verified: `src/farmbench/engine/value-added-processing.ts:555-557`, `:695-697` both return `RECORD_CAP_EXCEEDED` (source-verified).

## CUR-06 - No duplicate-batch idempotency
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:619-915`
- Why: a retried call on a partially consumed lot mints a second batch; there is no idempotency key.
- Fix: accept an optional idempotency key and return the existing batch for a repeat.
- Positive regression: two identical calls with the same key produce one batch.
- Negative regression: two calls without a key on a fully consumed lot return `INVALID_QUANTITY`.
- Re-verified: `src/farmbench/engine/value-added-processing.ts:619-915` has no dedupe key (source-verified).

## New findings (enhancement pass)

## NEW-01 - `sell_direct` caps cured lots at book value, so only `sell_product` pays the register
- Severity: High
- Evidence: source-verified (arithmetic)
- Location: `src/farmbench/tools/registry/market-channels.ts:1054-1055`, `:1100-1135`; `src/farmbench/engine/market-sale-paths.ts:687-690`; contrast `src/farmbench/tools/registry/markets.ts:215-231`.
- Why: stage 05 claimed both outlets price from the register, but `settledLotPriceCents` pays `min(bookPerKg, gradeAdjustedMarketPriceCents)`. At `graded-carcass` = 210 ¢/lb ≈ 463 ¢/kg, book/kg = (463 + 22 × 25/60 + 540) / 0.72 ≈ 1,406 ¢ against the 3,000 ¢ register, so the direct outlet realises less than half the register. This is the same canonical defect as F-BUTTER-01, F-CHEESE-01 and F-CANNING-01.
- Fix: for finished goods, skip the book-value cap in `settledLotPriceCents` (or pass a `finishedGood` flag) and settle from the engine register, still applying channel premium, certification and counterparty terms.
- Positive regression: sell equal quantities of one cured batch via both outlets on a zero-premium channel; assert equal per-kg prices.
- Negative regression: a caller price is ignored and echoed; an ordinary crop lot still hits the book cap.

## NEW-02 - Labour rate is published per minute but charged per hour
- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:305`, `:743-748`; same pattern `src/farmbench/engine/postharvest.ts:193`, `:527-532`.
- Why: the constant is documented as cents per minute but the formula divides by 60, so curing labour is 9.17 ¢/kg raw instead of 550 ¢/kg. `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800` (30 ¢/min) matches `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30`, indicating the per-minute reading is intended. Book values, margins and CUR-05's threshold all move.
- Fix: remove `/ 60` from both labour formulas (or rename both constants to `..._PER_HOUR` and re-document), then recalibrate `salePriceCentsPerKg`.
- Positive regression: 60 kg consumed at 1 min/kg charges 1,500 ¢ at 25 ¢/min.
- Negative regression: the post-harvest band still charges 30 ¢/min and the two bands stay independent.

## Enhancement pass summary

Re-derived against current source on the fixed setup (seed 42, `standard` opening, 365-day horizon); runtime not re-probed.

| Disposition | Findings |
|---|---|
| Confirmed | CUR-01, CUR-02, CUR-03, CUR-04, CUR-06 |
| Corrected | CUR-05 (Medium -> Low, reachability) |
| Invalidated | none |
| Superseded | none |
| Needs-runtime | none |
| New | NEW-01 (High), NEW-02 (Medium) |

Counts: **5 confirmed / 1 corrected / 0 invalidated / 2 new.**

Shared root causes: NEW-01 is the canonical direct-outlet book cap reported as F-BUTTER-01/F-CHEESE-01/F-CANNING-01; NEW-02 is shared by all four processing-line reports.
