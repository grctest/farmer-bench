# Findings and fixes - freezing line

Counts: **0 Critical, 2 High, 3 Medium, 6 Low** (11 findings). Source-verified unless labelled. Not runtime-probed.

---

## F-FREEZING-01 - Direct-channel finished-good sale is capped at book value

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:1100-1137`; `src/farmbench/engine/market-sale-paths.ts:633-700`; contrast `src/farmbench/tools/registry/markets.ts:215-231`.
- **Why it matters:** `sell_product` pays 1,500 ¢/kg; `sell_direct` pays `min(bookPerKg, register)` (~518 ¢/kg at an illustrative raw value). Same lot, ~3× difference. Contradicts `lat.md/crop-operations.md:98`.
- **Re-verified:** `settledLotPriceCents` still caps the payable at `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` (`market-sale-paths.ts:674-701`), `sell_direct` passes the register only as the market quote (`market-channels.ts:1100-1115`), and `sell_product` settles at the register (`markets.ts:159,215-231`) (source-verified).
- **Exact fix:** For finished goods skip the book-value cap in `settledLotPriceCents` and settle from the engine register, still applying channel premium, certification and counterparty terms.
- **Positive regression:** Sell equal quantities of one batch via both outlets on a zero-premium channel; assert equal per-kg prices.
- **Negative regression:** A caller price is ignored and echoed; an ordinary crop lot still hits the book cap.

---

## F-FREEZING-02 - Register price yields an extreme margin over processing cost

- **Severity:** High
- **Evidence class:** source-verified (arithmetic)
- **Location:** `src/farmbench/engine/value-added-processing.ts:105-127` (price 1,500, yield 0.97, energy 480, labour 6) versus `:743-753` and `tools/registry/markets.ts:215-231`.
- **Why it matters:** Cost is ~483 ¢/kg raw plus raw value while the finished good sells at 1,500 ¢/kg with 0.97 yield. At 300 kg/day the arithmetic margin is ~285,750 ¢/day (payback ~20 days), robust to a raw value up to 200 ¢/kg (~231,750 ¢/day).
- **Re-verified:** With current constants labour = 6 × 25/60 = 2.5 ¢/kg and energy = 480 ¢/kg, so processing cost = 482.5 ¢/kg (`value-added-processing.ts:109-110,743-753`; `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` at `:305`); register 1,500 ¢/kg at `:126`; at 300 kg/day → 291 kg output → 436,500 ¢ gross vs 144,750 ¢ cash cost, i.e. ~285,750 ¢/day at 20 ¢/kg raw value (source-verified arithmetic). The conclusion survives the labour-unit issue in NEW-01: even at 150 ¢/kg labour the margin stays ~241,500 ¢/day.
- **Exact fix:** Recalibrate `salePriceCentsPerKg` or the line's labour/energy so a well-run batch leaves a modest margin (as the comment at `:48-54` claims), or add a daily register-sale constraint.
- **Positive regression:** A full-capacity day of freezing then selling at the register yields a margin within a documented band (e.g. <= 2× cost).
- **Negative regression:** A spoiled or withdrawal-blocked lot still yields zero revenue.

---

## F-FREEZING-03 - Processing redirect points freezing output at the lower-paying outlet

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/value-added-processing.ts:129-132`.
- **Why it matters:** Successful freezing (and canning) returns `redirect: ['sell_direct']`, the book-capped outlet (F-FREEZING-01).
- **Re-verified:** the redirect is still `kind === undefined || kind === 'canning' || kind === 'freezing' ? { redirect: ['sell_direct'] } : {}` at `tools/registry/value-added-processing.ts:129-132` (source-verified).
- **Exact fix:** Redirect to `sell_product` for finished goods while `sell_direct` under-settles, or remove the redirect.
- **Positive regression:** After a freezing batch the redirect names an outlet that pays the register.
- **Negative regression:** For a flower line the redirect is unchanged.

---

## F-FREEZING-04 - `sell_product` first-lot selection blocks fresh lots behind spoiled ones

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:170-175`, `:203-214`, `:865-867`.
- **Why it matters:** A spoiled first lot makes the sale fail with `EXPIRED_PRODUCT` and no next tool.
- **Re-verified:** `sellFinishedGoodLot` still picks the first lot by `productId` with `quantity > 0` (`markets.ts:170-175`), the gate then returns `EXPIRED_PRODUCT` (`:203-214`), and the tool returns the failure with no `enablingTool` (`:865-867`) (source-verified).
- **Exact fix:** Prefer unblocked lots or return the blocking lot id with `enablingTool: 'dispose_expired_finished_good'`.
- **Positive regression:** Spoiled + fresh lots: the fresh one sells and the skipped spoiled one is named.
- **Negative regression:** Only a spoiled lot: `EXPIRED_PRODUCT` with the enabling tool and no state change.

---

## F-FREEZING-05 - Raw lot grade/quality is not propagated to the finished lot

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:844-850`.
- **Why it matters:** Equal-value raw lots of different grade produce identical `frozen` lots; only value carries quality.
- **Re-verified:** for non-flower sources the output grade is always `profile.grade` (`frozen`) at `value-added-processing.ts:845-850`; the new flower-only branch propagates `source.grade`/`storageQuality` (`:845-853`), so the finding still holds for the freezing line's produce inputs (source-verified).
- **Exact fix:** Derive and persist the output grade from source quality (never a caller grade), or document the omission.
- **Positive regression:** High-grade vs low-grade raw lots yield different documented finished grades.
- **Negative regression:** A caller `grade` is ignored and echoed.

---

## F-FREEZING-06 - Pending-expiry alert deadline ignores year rollover

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-alerts.ts:2016` vs `:1969-1974`.
- **Why it matters:** `deadlineDay = producedDay + shelfLifeDays` can exceed 365; `daysToExpiry` is correct, so the alert is internally inconsistent.
- **Re-verified:** `deadlineDay: row.batch.producedDay + row.batch.shelfLifeDays` at `observe-alerts.ts:2016`, while `daysToExpiry` is computed on the year-inclusive ordinal at `:1969-1974` (source-verified).
- **Exact fix:** Compute the deadline as an ordinal and convert to `{yearIndex, day}`.
- **Positive regression:** Produced day 300, 180-day life → deadline normalised into the next year.
- **Negative regression:** Produced day 10 → same-year deadline.

---

## F-FREEZING-07 - No idempotency guard on `process_value_added_batch`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:619-915`.
- **Why it matters:** Retried calls consume more raw lot and post again; bounded by capacity/stock, not a mint, but unsafe retry.
- **Re-verified:** the handler still has no idempotency key or same-source duplicate guard (`value-added-processing.ts:619-915`; `tools/registry/value-added-processing.ts:105-148`) (source-verified).
- **Exact fix:** Add an `idempotencyKey` or a same-day same-source-lot duplicate guard.
- **Positive regression:** Same key twice returns the first batch with no extra mutation.
- **Negative regression:** Different keys with capacity create two batches.

---

## F-FREEZING-08 - Value-added invariants are shallow

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/state/invariants-extra.ts:846-880`.
- **Why it matters:** No batch-id uniqueness, sequence monotonicity, output-lot existence or spoiled-value consistency checks.
- **Re-verified:** `assertValueAddedState` checks caps, batchSequence range, line id/kind uniqueness and producedDay/shelfLife/spoiled types only (`invariants-extra.ts:846-880`) (source-verified).
- **Exact fix:** Extend `assertValueAddedState`.
- **Positive regression:** A well-formed two-batch state passes.
- **Negative regression:** Duplicate batch ids or a dangling output lot throws.

---

## F-FREEZING-09 - `sell_direct` schema admits `product_id` but the handler reads only `crop`/`cropId`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:421` vs `input-schema-fallbacks.ts` `COMMON_TOOL_ARG_KEYS`.
- **Why it matters:** A schema-following agent can pass `product_id` and get a silent empty-crop failure.
- **Re-verified:** the handler reads `stringArgAny(input, 'crop', 'cropId')` (`market-channels.ts:421`) while `product_id`/`productId` are merged into every fallback schema (`input-schema-fallbacks.ts:814-815`, `:979`) (source-verified).
- **Exact fix:** Read product aliases as crop, or remove them from this tool's schema.
- **Positive regression:** `crop: 'processed_freezing'` sells.
- **Negative regression:** Only `product_id` yields a `VALIDATION_ERROR` naming `crop`.

---

## F-FREEZING-10 - Packaging shelf-life bonus is reachable but economically dominated (VF4 caveat not reproducible)

- **Severity:** Low
- **Evidence class:** source-verified (contradicts committed-artifact caveat)
- **Location:** `src/farmbench/tools/input-schema-fallbacks.ts:245-250`, `:1038`; `tools/registry/value-added-processing.ts:115`; `value-added-processing.ts:296`, `:750-752`, `:799-800`.
- **Why it matters:** `packaged` is admitted by the schemas and read by the handler; it costs 3 ¢/kg consumed for +7 days life with no price benefit.
- **Re-verified:** `process_value_added_batch: ['packaged']` (`input-schema-fallbacks.ts:248`), the handler reads `input['packaged'] === true` (`tools/registry/value-added-processing.ts:115`), and the engine applies +7 days and the 3 ¢/kg cost (`value-added-processing.ts:296,750-752,799-805`) (source-verified). Nuance: it is not strictly dominated - it pays whenever it prevents the 60% spoilage haircut within 7 days - but it never raises the sale price.
- **Exact fix:** Add a packaging price/market benefit, or document it as shelf-life-only.
- **Positive regression:** `packaged: true` → `shelfLifeDays = 187` and a packaging cost.
- **Negative regression:** `packaged: false` → 180 days and no packaging cost.

---

## F-FREEZING-11 - Prompt/premise drift: postharvest family and window

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/postharvest.ts:45-101`, `:162-177`, `:294-321`.
- **Why it matters:** `POSTHARVEST_LINES` has no freezing and the 7-day window is a retention bound, not a batch gate.
- **Re-verified:** `POSTHARVEST_LINES` still has only `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `flower_grading` (`postharvest.ts:45-101`), and `POSTHARVEST_PROCESSING_WINDOW_DAYS` is used only by `pruneProcessedDays` (`:162-177`, `:294-321`) (source-verified).
- **Exact fix:** Documentation clarification in `lat.md/crop-operations.md` only.
- **Positive regression:** Assert the five postharvest ids and `freezing` in `PROCESSING_LINES`.
- **Negative regression:** A graded lot older than 7 days still processes.

---

## New findings (enhancement pass)

## NEW-01 - Labour rate is documented per minute but applied per hour (÷60)
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:298-305` (constant doc) vs `:743-748` (formula)
- **Why:** `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` is documented as cents per minute, but `labourCostCents = consumedKg × labourMinutesPerKg × 25 / 60`. For freezing (6 min/kg) the line charges 2.5 ¢/kg instead of 150 ¢/kg - a 60× understatement. The same ÷60 pattern exists at the postharvest band (`postharvest.ts:187-193,527-532`), so the two reports share the root cause; fixing one constant without the other would leave inconsistent labour authorities.
- **Fix:** Either rename both constants to `..._CENTS_PER_HOUR` (and keep the ÷60), or drop the ÷60 and recalibrate the rates so a batch margin stays in the documented band. Add a unit test asserting `minutes × centsPerMinute` without an implicit hour conversion.
- **Positive regression:** A freezing batch of 100 kg posts labour = 100 × 6 × 25 = 15,000 ¢ at the documented per-minute rate.
- **Negative regression:** Energy stays 480 ¢/kg and a zero-minute profile posts zero labour; a change to the value-added rate does not alter the postharvest band.

## NEW-02 - Pending-expiry alert sends the agent to the book-capped outlet
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-alerts.ts:2007-2024` (enablingTool `sell_direct` at `:2015`); `src/farmbench/tools/registry/markets.ts:751-754`, `:853`; `src/farmbench/tools/registry/market-channels.ts:1100-1137`
- **Why:** The pending-expiry alert's `enablingTool` is `sell_direct`, and its message says "sell through the direct channel", although `sell_product` is available whenever value-added stock exists (`markets.ts:751-754`) and pays the 1,500 ¢/kg register while `sell_direct` is capped at book (~518 ¢/kg; F-FREEZING-01). An agent following the alert loses ~3× on the sale it was told to make.
- **Fix:** Point the alert at `sell_product` for `processed_*` finished lots (keep `sell_direct` for graded non-processed lots), or list both with the price difference.
- **Positive regression:** A `processed_freezing` batch nearing expiry yields an alert whose enabling tool settles at the register.
- **Negative regression:** A graded postharvest lot (not `processed_*`) still points at `sell_direct`; a spoiled batch still points at `get_value_added_status`/`dispose_expired_finished_good`.

## NEW-03 - `get_value_added_status` omits capacity, age and a next tool for healthy lots
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/value-added-processing.ts:161-206`
- **Why:** The status payload reports lines, batches, profiles and per-lot price/revenue, but not remaining daily capacity, batch age/days-to-expiry, or an enabling tool for a healthy lot (only spoiled lots get `dispose_expired_finished_good` at `:184-189`). The prompt's stage 7 requires capacity, age, shelf life and the next enabling tool; `get_postharvest_status` already publishes `capacityRemainingKgByLine` and graded-lot age (`crop-animal-expansion.ts:156-193`), so this is an inconsistency between the two status tools. The stage-07 document notes the gap but it was never filed as a finding.
- **Fix:** Add `capacityRemainingKgByLine`, `ageDays`/`daysToExpiry` per batch and `enablingTool` (`sell_product`/`sell_direct`, or `process_value_added_batch`) to the payload.
- **Positive regression:** Status for an owned freezing line with one batch shows remaining kg today, days to expiry and the sale tool.
- **Negative regression:** A spoiled batch still reports `spoiled: true` with `dispose_expired_finished_good` and no positive capacity claim.

## Enhancement pass summary

- F-FREEZING-01: **Confirmed** (High) - book cap at `sell_direct` persists.
- F-FREEZING-02: **Confirmed** (High) - arithmetic re-derived with current constants; margin unchanged in order of magnitude.
- F-FREEZING-03: **Confirmed** (Medium) - redirect still `sell_direct`.
- F-FREEZING-04: **Confirmed** (Medium) - first-lot selection still blocks behind a spoiled lot, no enabling tool.
- F-FREEZING-05: **Confirmed** (Medium) - produce grade still not propagated (flower-only branch added).
- F-FREEZING-06: **Confirmed** (Low) - `deadlineDay` still un-normalised.
- F-FREEZING-07: **Confirmed** (Low) - no idempotency guard.
- F-FREEZING-08: **Confirmed** (Low) - invariants still shallow.
- F-FREEZING-09: **Confirmed** (Low) - schema/handler alias mismatch.
- F-FREEZING-10: **Confirmed** (Low) - packaged still reachable; VF4 caveat not reproducible; nuance added.
- F-FREEZING-11: **Confirmed** (Low) - prompt/premise drift.
- NEW-01: **New** (Low) - labour unit ÷60, shared with the postharvest report.
- NEW-02: **New** (Medium) - pending-expiry alert points at the under-settling outlet.
- NEW-03: **New** (Low) - value-added status readout gaps.
- Original 11 findings: 11 confirmed, 0 corrected, 0 invalidated. Enhanced counts: Critical 0 - High 2 - Medium 4 - Low 8 (14 findings).
- Evidence classes: source-verified for every disposition. No runtime probe; economic result stays not runtime-probed.
