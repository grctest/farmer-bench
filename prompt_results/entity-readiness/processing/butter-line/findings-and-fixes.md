# Findings and fixes - butter line

Counts: **0 Critical, 1 High, 2 Medium, 5 Low** (8 findings). Source-verified unless labelled. Not runtime-probed.

---

## F-BUTTER-01 - Direct-channel finished-good sale is capped at book value

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:1100-1137`; `src/farmbench/engine/market-sale-paths.ts:633-700`; contrast `src/farmbench/tools/registry/markets.ts:215-231`.
- **Why it matters:** `sell_product` pays the 9,500 ¢/kg register; `sell_direct` pays `min(bookPerKg, register)`, which for butter is ~7,919 ¢/kg at an illustrative milk value. Same lot, two prices. Contradicts `lat.md/crop-operations.md:98`.
- **Exact fix:** For finished goods, skip the book-value cap in `settledLotPriceCents` and settle from the engine register (still applying channel premium, certification and counterparty terms).
- **Positive regression:** Process one batch; sell equal quantities via both outlets on a zero-premium channel; assert equal per-kg prices.
- **Negative regression:** `sell_direct` with `priceCentsPerKg: 999999` settles unchanged and echoes `ignoredArgs`; an ordinary crop lot still hits the book cap.
- **Re-verified:** `src/farmbench/engine/market-sale-paths.ts:690` (`Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`), fed by `src/farmbench/tools/registry/market-channels.ts:1054-1055` (`rawBasePrice = finishedPrice`) and `:1100-1115` (source-verified). Arithmetic with milk at the catalog 42 ¢/lb = 92.6 ¢/kg: book/kg = (92.6 + 9 × 25/60 + 260) / 0.045 ≈ 7,919 ¢ < 9,500 ¢ register, so the cap binds. The `process_value_added_batch` description (`tools/registry/value-added-processing.ts:104`) also steers the agent to `sell_direct` first. Interaction: if NEW-01 is fixed by charging the full per-minute labour rate, book/kg rises to ≈ 12,836 ¢ and this cap stops binding for butter - calibrate the two together.

---

## F-BUTTER-02 - `sell_product` first-lot selection blocks fresh lots behind spoiled ones

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:170-175`, `:203-214`, `:865-867`.
- **Why it matters:** A spoiled older butter lot makes `sell_product` return `EXPIRED_PRODUCT` with no next tool, hiding the fresh lot.
- **Exact fix:** Prefer unblocked lots or return the blocking lot id with `enablingTool: 'dispose_expired_finished_good'`.
- **Positive regression:** Spoiled + fresh lots; the fresh one sells and the skipped spoiled one is named.
- **Negative regression:** Only a spoiled lot; `EXPIRED_PRODUCT` with the enabling tool and no state change.
- **Correction (source-verified):** the finished-good branch of `sell_product` never reads `lotId`/`lot_id` at all (`src/farmbench/tools/registry/markets.ts:844-867`), so an agent cannot target the fresh lot even when it names one; and `sell_direct` shares the same first-matching-lot selection (`src/farmbench/tools/registry/market-channels.ts:549-629`) before its gate at `:809-827`.
- **Improved fix:** add `lotId` support to `sellFinishedGoodLot`, prefer unblocked lots when no lot is named, and return the blocking lot id with `enablingTool: 'dispose_expired_finished_good'`. Regression scenario to add: two lots, a named fresh `lotId` sells even though an older spoiled lot exists.

---

## F-BUTTER-03 - Raw lot grade/quality is not propagated to the finished lot

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:844-850`.
- **Why it matters:** Equal-value raw lots of different grade produce identical `artisan` butter; only value carries quality.
- **Exact fix:** Derive and persist the output grade from source quality (no caller grade); or document the deliberate omission.
- **Positive regression:** High-grade vs low-grade raw lots yield different documented finished grades.
- **Negative regression:** A caller `grade` is ignored and echoed.
- **Re-verified:** `src/farmbench/engine/value-added-processing.ts:844-850` (grade = `profile.grade` unless flower source); caller grade is echoed at `src/farmbench/tools/registry/value-added-processing.ts:133-138` (source-verified).

---

## F-BUTTER-04 - Pending-expiry alert deadline ignores year rollover

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-alerts.ts:2016` vs `:1969-1974`.
- **Why it matters:** A late-year batch reports an impossible deadline day (>365) while `daysToExpiry` is correct.
- **Exact fix:** Compute the deadline as an ordinal and convert back to `{yearIndex, day}`.
- **Positive regression:** Produced day 350, 45-day life → deadline day 30 of next year.
- **Negative regression:** Produced day 10 → same-year deadline.
- **Re-verified:** `src/farmbench/engine/observe-alerts.ts:2016` (`deadlineDay: producedDay + shelfLifeDays`) vs the ordinal `daysToExpiry` at `:1969-1974` (source-verified).

---

## F-BUTTER-05 - Prompt/premise drift: postharvest family and window

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/postharvest.ts:45-101`, `:162-177`, `:294-321`.
- **Why it matters:** `POSTHARVEST_LINES` has no butter and the 7-day window is a retention bound, not a batch gate.
- **Exact fix:** Documentation clarification in `lat.md/crop-operations.md` only.
- **Positive regression:** Assert the five postharvest ids and `butter` in `PROCESSING_LINES`.
- **Negative regression:** A graded lot older than 7 days still processes.
- **Re-verified:** `src/farmbench/engine/postharvest.ts:45-101` (`POSTHARVEST_LINES` = wash_pack, hydro_cooler, forced_air_cooler, grader_sizer, flower_grading) and `:294-321` (`POSTHARVEST_PROCESSING_WINDOW_DAYS` used only to prune `processedKg` day keys) (source-verified).

---

## F-BUTTER-06 - No idempotency guard on `process_value_added_batch`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:619-915`.
- **Why it matters:** Retried calls consume more raw lot and post again; bounded, not a mint, but unsafe retry.
- **Exact fix:** Add an `idempotencyKey` or a same-day same-source-lot duplicate guard.
- **Positive regression:** Same key twice returns the first batch with no extra mutation.
- **Negative regression:** Different keys with capacity create two batches.
- **Re-verified:** `src/farmbench/engine/value-added-processing.ts:619-915` has no dedupe key; a retry consumes the remaining raw units and posts a second cost (bounded by capacity and stock) (source-verified).

---

## F-BUTTER-07 - Value-added invariants are shallow

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/state/invariants-extra.ts:846-880`.
- **Why it matters:** No batch-id uniqueness, sequence monotonicity, output-lot existence or spoiled-value consistency checks.
- **Exact fix:** Extend `assertValueAddedState`.
- **Positive regression:** A well-formed two-batch state passes.
- **Negative regression:** Duplicate batch ids or a dangling output lot throws.
- **Re-verified:** `src/farmbench/engine/state/invariants-extra.ts:846-880` checks caps, line-kind validity, batch produced-day/shelf life and the `spoiled` boolean only (source-verified).

---

## F-BUTTER-08 - `sell_direct` schema admits `product_id` but the handler reads only `crop`/`cropId`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:421` vs `input-schema-fallbacks.ts` `COMMON_TOOL_ARG_KEYS`.
- **Why it matters:** A schema-following agent can pass `product_id` and get a silent empty-crop failure.
- **Exact fix:** Read product aliases as crop, or remove them from this tool's schema.
- **Positive regression:** `crop: 'processed_butter'` sells.
- **Negative regression:** Only `product_id` yields a `VALIDATION_ERROR` naming `crop`.
- **Correction (source-verified):** the failure is not silent. With only `product_id`, `crop` resolves to `''` (`src/farmbench/tools/registry/market-channels.ts:421`) and the handler returns `VALIDATION_ERROR` with `reason: 'channel does not accept this crop'` (`:486-500`). The schema/handler parity drift is real; only the "silent" description is off. `sell_product` does read `product_id` (`src/farmbench/tools/registry/markets.ts:846-852`), so the asymmetry is between the two outlets.

---

## F-BUTTER-09 - Packaging shelf-life bonus is reachable but economically dominated (VF4 caveat not reproducible)

- **Severity:** Low
- **Evidence class:** source-verified (contradicts committed-artifact caveat)
- **Location:** `src/farmbench/tools/input-schema-fallbacks.ts:245-250`, `:1038`; `tools/registry/value-added-processing.ts:115`; `value-added-processing.ts:296`, `:750-752`, `:799-800`.
- **Why it matters:** `packaged` is admitted by the schemas and read by the handler, so it is reachable; it costs 3 ¢/kg consumed for +7 days shelf life with no price benefit.
- **Exact fix:** Add a packaging price/market benefit, or document it as shelf-life-only.
- **Positive regression:** `packaged: true` → `shelfLifeDays = 52` (45+7) and a packaging cost.
- **Negative regression:** `packaged: false` → 45 days and no packaging cost.
- **Re-verified:** `src/farmbench/tools/input-schema-fallbacks.ts:245-250` (`packaged` in `VALUE_ADDED_HANDLER_ARG_KEYS`), `:1038` (boolean), `src/farmbench/tools/registry/value-added-processing.ts:115` (`input['packaged'] === true`), `src/farmbench/engine/value-added-processing.ts:296`, `:750-752`, `:799-800` (source-verified). The prompt caveat is stale.

---

## New findings (enhancement pass)

## NEW-01 - Labour rate is published per minute but charged per hour

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:305` (`VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25`) and `:743-748` (`labour = consumedKg × labourMinutesPerKg × 25 / 60`); same pattern at `src/farmbench/engine/postharvest.ts:193`, `:527-532`.
- **Why it matters:** the constant and its documentation say cents per minute, but the formula divides by 60, charging 1/60 of the published rate (butter: 3.75 ¢/kg raw instead of 225 ¢/kg). `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800` (= 30 ¢/min, `src/farmbench/engine/direct-channels.ts:12`) exactly matches `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30`, which indicates the per-minute reading is intended. Every line's book value, margin and the direct-outlet cap arithmetic are understated.
- **Exact fix:** remove `/ 60` from both labour formulas (or rename both constants to `..._PER_HOUR` and fix the documentation), then recalibrate `salePriceCentsPerKg` per line. Do not change only one of the two callers.
- **Positive regression:** 60 kg consumed at 1 min/kg on a value-added line charges 1,500 ¢ at 25 ¢/min.
- **Negative regression:** the post-harvest band still charges 30 ¢/min and the two labour bands remain independent constants.

## NEW-02 - Expired finished-good block at `sell_direct` names the wrong enabling tool

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:809-826` (`enablingTool: block === 'EXPIRED_PRODUCT' ? 'get_food_safety_status' : 'process_value_added_batch'`).
- **Why it matters:** an expired finished lot is recovered with `dispose_expired_finished_good` - the status tool itself returns that tool for a spoiled lot (`src/farmbench/tools/registry/value-added-processing.ts:184-189`) - not with `get_food_safety_status`, so the hint sends the agent into a dead-end read. `sell_product` returns no enabling tool at all (F-BUTTER-02).
- **Exact fix:** return `enablingTool: 'dispose_expired_finished_good'` for `EXPIRED_PRODUCT` at `sell_direct`, and add the same enabling tool to `sell_product`'s error data (`src/farmbench/tools/registry/markets.ts:865-867`).
- **Positive regression:** selling an expired butter lot returns `EXPIRED_PRODUCT` with `enablingTool: dispose_expired_finished_good` at both outlets.
- **Negative regression:** a withdrawal-blocked lot returns `WITHDRAWAL_ACTIVE` with its own enabling tool and no disposal hint.

---

## Enhancement pass summary

Re-derived against current source on the fixed setup (seed 42, `standard` opening, 365-day horizon); runtime not re-probed.

| Disposition | Findings |
|---|---|
| Confirmed | F-BUTTER-01, F-BUTTER-03, F-BUTTER-04, F-BUTTER-05, F-BUTTER-06, F-BUTTER-07, F-BUTTER-09 |
| Corrected | F-BUTTER-02 (scope), F-BUTTER-08 (description) |
| Invalidated | none |
| Superseded | none |
| Needs-runtime | none |
| New | NEW-01 (Medium), NEW-02 (Low) |

Counts: **7 confirmed / 2 corrected / 0 invalidated / 2 new.**

Shared root causes: F-BUTTER-01 is the same canonical direct-outlet book cap reported as F-CHEESE-01 and F-CANNING-01 (fix once in `settledLotPriceCents`). NEW-01 is shared by all four processing-line reports and by the post-harvest labour path.
