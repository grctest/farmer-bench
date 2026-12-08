# Findings and fixes - cheese line

Ranked Critical / High / Medium / Low. Every finding is source-verified unless labelled otherwise. Runtime behaviour is not re-probed.

Counts: **0 Critical, 1 High, 2 Medium, 5 Low** (8 findings).

---

## F-CHEESE-01 - Direct-channel finished-good sale is capped at book value, so outlets pay different prices

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:1100-1137` (`settledLotPriceCents` call passing `valueCents: lot.valueCents`); `src/farmbench/engine/market-sale-paths.ts:633-700` (`payable = Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`); contrast `src/farmbench/tools/registry/markets.ts:215-231` + `src/farmbench/engine/markets.ts:942-950`.
- **Why it matters:** `sell_product` pays the published 8,500 ¢/kg register for `processed_cheese`, but `sell_direct` computes book value per kg and pays `min(book, register)`. For a finished good book is normally well below register, so the same lot fetches materially less on the direct channel. This contradicts the design intent in `lat.md/crop-operations.md:98` ("price them from that register") and makes the advertised register price unreachable on the outlet the processing tool redirects produce lines toward.
- **Exact fix:** In `settledLotPriceCents` (or its caller for finished goods), when `finishedPrice !== undefined` treat the engine register as the market price and do not cap payable at the lot's book value - e.g. pass a `finishedGood: true` input that skips the `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` branch and uses `gradeAdjustedMarketPriceCents` (still applying channel premium, certification and counterparty terms). Keep the book-value cap for ordinary crop lots.
- **Positive regression:** Process one cheese batch, then sell equal quantities via `sell_product` and via `sell_direct` on a zero-premium direct channel; assert the per-kg settlement prices are equal (both 8,500 before channel terms).
- **Negative regression:** Call `sell_direct` with `priceCentsPerKg: 999999`; assert the settlement price is unchanged and the key is echoed in `ignoredArgs`. Call it on an ordinary crop lot and assert the book-value cap still applies.
- **Re-verified:** `src/farmbench/engine/market-sale-paths.ts:690`; `src/farmbench/tools/registry/market-channels.ts:1054-1055`, `:1100-1115`; `src/farmbench/tools/registry/markets.ts:215-231`; `src/farmbench/engine/markets.ts:942-950` (source-verified). Arithmetic at milk = 42 ¢/lb = 92.6 ¢/kg: book/kg = (92.6 + 18 × 25/60 + 420) / 0.11 ≈ 4,728 ¢ vs the 8,500 ¢ register - a ~44% shortfall. Interaction: fixing NEW-01 (full per-minute labour) raises book/kg to ≈ 8,751 ¢, which would stop the cap binding for cheese; calibrate the two together.

---

## F-CHEESE-02 - `sell_product` picks the first matching lot, so a spoiled lot blocks a fresh one with no enabling tool

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:170-175` (first matching lot), `:203-214` (gate), `:865-867` (error data lacks `enablingTool`).
- **Why it matters:** If two cheese lots exist and the older one is spoiled, `sell_product` always selects the spoiled lot, returns `EXPIRED_PRODUCT`, and gives the agent no next tool. The fresh lot cannot be sold through this outlet until the agent independently disposes of the spoiled one. Material agent friction and a hidden prerequisite.
- **Exact fix:** In `sellFinishedGoodLot`, when a named `lotId` is absent, prefer non-blocked lots (or return the blocking lot id plus `enablingTool: 'dispose_expired_finished_good'` in the error data). Do not silently skip a withdrawal-blocked lot; only skip `EXPIRED_PRODUCT` with a clear notice.
- **Positive regression:** Create a spoiled cheese lot and a fresh cheese lot; call `sell_product` without a lot id; assert the fresh lot sells and the response names the skipped spoiled lot.
- **Negative regression:** Create only a spoiled lot; assert `sell_product` returns `EXPIRED_PRODUCT` with `enablingTool: dispose_expired_finished_good` and that no inventory or cash changes.
- **Correction (source-verified):** `sellFinishedGoodLot` never reads `lotId`/`lot_id` (`src/farmbench/tools/registry/markets.ts:844-867`), so a fresh lot cannot be targeted by id either; `sell_direct` shares the same first-matching-lot selection (`src/farmbench/tools/registry/market-channels.ts:549-629`).
- **Improved fix:** add `lotId` support to `sellFinishedGoodLot`, prefer unblocked lots when none is named, and return the blocking lot id with `enablingTool: 'dispose_expired_finished_good'`. Regression: two lots, a named fresh `lotId` sells even though an older spoiled lot exists.

---

## F-CHEESE-03 - Raw lot grade/quality is not propagated to the finished lot

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:844-850` (grade = `profile.grade` unless flower source).
- **Why it matters:** A high-grade raw lot and a low-grade raw lot of equal booked value yield identical `artisan` cheese. Grade-based quality signals are lost at the processing boundary; only value carries through. This makes the "raw lot quality feeds the batch" claim only partially true.
- **Exact fix:** Derive the output grade from persisted source quality (e.g. `source.grade`, `storageQuality`) combined with the profile, and persist the derivation; do not read any caller grade. If the design intentionally ignores grade, document it in `lat.md/crop-operations.md`.
- **Positive regression:** Process an `A` graded raw lot and a `cull`/`C` raw lot; assert the finished grades differ and match the documented mapping.
- **Negative regression:** Pass `grade: 'prime'` to `process_value_added_batch`; assert the finished grade is unchanged and `grade` appears in `ignoredArgs`.
- **Re-verified:** `src/farmbench/engine/value-added-processing.ts:844-850`; caller grade echoed at `src/farmbench/tools/registry/value-added-processing.ts:133-138` (source-verified).

---

## F-CHEESE-04 - Pending-expiry alert `deadlineDay` ignores year rollover

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-alerts.ts:2016` (`deadlineDay: producedDay + shelfLifeDays`) versus the ordinal-correct `daysToExpiry` at `:1969-1974`.
- **Why it matters:** A batch produced late in a year reports a deadline day beyond 365, which is not a valid calendar day; agents may mis-schedule sales. `daysToExpiry` is correct, so the alert is internally inconsistent.
- **Exact fix:** Compute the deadline as an ordinal and convert back to `{yearIndex, day}` (or emit `deadlineOrdinal` plus `daysToExpiry`), reusing the same helper as `daysToExpiry`.
- **Positive regression:** Produce a batch on day 350 of year 0 with a 60-day shelf life; assert the alert deadline resolves to day 45 of year 1.
- **Negative regression:** Produce a batch on day 10; assert the deadline is day 10 + shelf life in the same year.
- **Re-verified:** `src/farmbench/engine/observe-alerts.ts:2016` vs `:1969-1974` (source-verified).

---

## F-CHEESE-05 - Prompt/premise drift: postharvest family and processing window claims

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/postharvest.ts:45-101` (`POSTHARVEST_LINES` has no cheese), `:162-177` and `:294-321` (`POSTHARVEST_PROCESSING_WINDOW_DAYS` prunes capacity day keys).
- **Why it matters:** The prompt asks to verify that `POSTHARVEST_LINES` loads `cheese` and that the 7-day window gates batch input. Neither is true; the window is a retention bound, not a gate. Leaving this unrecorded would produce a false "failed" verdict for a correct design.
- **Exact fix:** Documentation only: clarify in `lat.md/crop-operations.md` that postharvest and value-added lines are separate families and that the 7-day window bounds the processed-mass ledger.
- **Positive regression:** Assert `POSTHARVEST_LINES` contains exactly the five postharvest ids and `PROCESSING_LINES` contains `cheese`.
- **Negative regression:** Assert that processing a graded lot older than 7 days still succeeds (the window does not gate it).
- **Re-verified:** `src/farmbench/engine/postharvest.ts:45-101` and `:294-321` (source-verified).

---

## F-CHEESE-06 - No idempotency guard on `process_value_added_batch`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:619-915` (no dedupe key).
- **Why it matters:** A retried call after a successful mutation consumes more raw lot and posts a second cost. It is bounded by capacity and raw stock so it cannot mint, but it is not a safe retry.
- **Exact fix:** Add an optional `idempotencyKey` (batch id derived from line+source lot+day+counter) and return the prior result when the key repeats, or refuse a same-day duplicate for the same source lot with a specific code.
- **Positive regression:** Call twice with the same idempotency key; assert the second returns the first batch and no extra inventory/cash change.
- **Negative regression:** Call twice with different keys and available capacity; assert two distinct batches are created.
- **Re-verified:** `src/farmbench/engine/value-added-processing.ts:619-915` has no dedupe key (source-verified).

---

## F-CHEESE-07 - Value-added invariants are shallow

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/state/invariants-extra.ts:846-880`.
- **Why it matters:** It checks caps, line kind and batch day/shelf life but not batch-id uniqueness, `batchSequence >= max(batch ids)`, that each batch's `outputLotId` exists and is unique, or that a spoiled batch's lot has received the haircut. A corrupted state could pass.
- **Exact fix:** Extend `assertValueAddedState` with those checks.
- **Positive regression:** A well-formed state with two batches passes.
- **Negative regression:** A state with two batches sharing `VAL-BATCH-1`, or a batch pointing at a missing lot, throws.
- **Re-verified:** `src/farmbench/engine/state/invariants-extra.ts:846-880` (caps, line kind, day/shelf life, `spoiled` boolean only) (source-verified).

---

## F-CHEESE-08 - `sell_direct` schema admits `product_id` but the handler only reads `crop`/`cropId`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:421` versus the shared key set in `input-schema-fallbacks.ts` (`COMMON_TOOL_ARG_KEYS`, `:778-936`).
- **Why it matters:** An agent following the schema may pass `product_id` and have it silently ignored, yielding an empty-crop error. Schema/handler parity drift.
- **Exact fix:** Either read `product`/`productId` as crop aliases in the sell_direct handler, or remove them from that tool's exported schema.
- **Positive regression:** `sell_direct` with `crop: 'processed_cheese'` sells.
- **Negative regression:** `sell_direct` with only `product_id: 'processed_cheese'` returns a specific `VALIDATION_ERROR` naming `crop`, not a silent no-op.
- **Correction (source-verified):** with only `product_id`, `crop` resolves to `''` (`src/farmbench/tools/registry/market-channels.ts:421`) and the handler returns `VALIDATION_ERROR` (`channel does not accept this crop`, `:486-500`). `sell_product` does read `product_id` (`src/farmbench/tools/registry/markets.ts:846-852`).

---

## F-CHEESE-09 - Packaging shelf-life bonus is reachable but economically dominated (VF4 caveat not reproducible)

- **Severity:** Low
- **Evidence class:** source-verified (contradicts committed-artifact caveat)
- **Location:** `src/farmbench/tools/input-schema-fallbacks.ts:245-250` (adds `packaged`), `:1038` (boolean typing); `src/farmbench/tools/registry/value-added-processing.ts:115`; `src/farmbench/engine/value-added-processing.ts:296`, `:750-752`, `:799-800`.
- **Why it matters:** The prompt's remaining caveat says the `packaged` shelf-life bonus is unreachable. In current source `packaged` is admitted by the exported and validation schemas and read by the handler, so it is reachable. It costs 3 ¢/kg consumed and adds 7 days of shelf life with no price increase, so it is economically dominated but not unreachable.
- **Exact fix:** If packaging is meant to be valuable, add a price or market-access benefit; otherwise document it as a shelf-life-only option and keep the schema.
- **Positive regression:** `process_value_added_batch` with `packaged: true` yields `shelfLifeDays = 67` and a packaging cost in the ledger.
- **Negative regression:** `packaged: false` yields `shelfLifeDays = 60` and no packaging cost.
- **Re-verified:** `src/farmbench/tools/input-schema-fallbacks.ts:245-250`, `:1038`; `src/farmbench/tools/registry/value-added-processing.ts:115`; `src/farmbench/engine/value-added-processing.ts:296`, `:750-752`, `:799-800` (source-verified).

---

## New findings (enhancement pass)

## NEW-01 - Labour rate is published per minute but charged per hour

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:305` (`VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25`) and `:743-748` (formula divides by 60); same pattern at `src/farmbench/engine/postharvest.ts:193`, `:527-532`.
- **Why it matters:** cheese labour is charged at 7.5 ¢/kg raw instead of 450 ¢/kg at the documented per-minute rate, understating cost, book value and the F-CHEESE-01 cap arithmetic (fixing it would raise book/kg above the register). `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800` (= 30 ¢/min, `src/farmbench/engine/direct-channels.ts:12`) matches `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30`, indicating the per-minute reading is intended.
- **Exact fix:** remove `/ 60` from both labour formulas (or rename both constants to `..._PER_HOUR` and re-document), then recalibrate `salePriceCentsPerKg`. Do not change only one caller.
- **Positive regression:** 60 kg consumed at 1 min/kg charges 1,500 ¢ at 25 ¢/min.
- **Negative regression:** the post-harvest band still charges 30 ¢/min and the two bands stay independent.

---

## Enhancement pass summary

Re-derived against current source on the fixed setup (seed 42, `standard` opening, 365-day horizon); runtime not re-probed.

| Disposition | Findings |
|---|---|
| Confirmed | F-CHEESE-01, F-CHEESE-03, F-CHEESE-04, F-CHEESE-05, F-CHEESE-06, F-CHEESE-07, F-CHEESE-09 |
| Corrected | F-CHEESE-02 (scope), F-CHEESE-08 (description) |
| Invalidated | none |
| Superseded | none |
| Needs-runtime | none |
| New | NEW-01 (Medium) |

Counts: **7 confirmed / 2 corrected / 0 invalidated / 1 new.**

Shared root causes: F-CHEESE-01 is the same canonical direct-outlet book cap as F-BUTTER-01 and F-CANNING-01; NEW-01 is shared by all four processing-line reports.
