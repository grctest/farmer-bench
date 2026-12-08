# Findings and fixes - canning line

Counts: **0 Critical, 2 High, 3 Medium, 7 Low** (12 findings). Source-verified unless labelled. Not runtime-probed.

---

## F-CANNING-01 - Direct-channel finished-good sale is capped at book value

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:1100-1137`; `src/farmbench/engine/market-sale-paths.ts:633-700`; contrast `src/farmbench/tools/registry/markets.ts:215-231`.
- **Why it matters:** `sell_product` pays 1,200 ¢/kg; `sell_direct` pays `min(bookPerKg, register)` (~373 ¢/kg at an illustrative raw value). Same lot, ~3× price difference. Contradicts `lat.md/crop-operations.md:98`.
- **Exact fix:** For finished goods skip the book-value cap in `settledLotPriceCents` and settle from the engine register, still applying channel premium, certification and counterparty terms.
- **Positive regression:** Sell equal quantities of one batch via both outlets on a zero-premium channel; assert equal per-kg prices.
- **Negative regression:** A caller price is ignored and echoed; an ordinary crop lot still hits the book cap.
- **Re-verified:** `src/farmbench/engine/market-sale-paths.ts:690`; `src/farmbench/tools/registry/market-channels.ts:1054-1055`, `:1100-1115` (source-verified). At r = 20 ¢/kg raw produce, book/kg = (20 + 14 × 25/60 + 310) / 0.9 ≈ 373 ¢ against the 1,200 ¢ register, so the cap binds by ~3.2×.

---

## F-CANNING-02 - Register price yields an extreme margin over processing cost

- **Severity:** High
- **Evidence class:** source-verified (arithmetic)
- **Location:** `src/farmbench/engine/value-added-processing.ts:82-104` (price 1,200, yield 0.9, energy 310, labour 14) versus `:743-753` (cost) and `src/farmbench/tools/registry/markets.ts:215-231` (register settlement).
- **Why it matters:** Cost is ~316 ¢/kg raw plus raw value, while the finished good sells at 1,200 ¢/kg with 0.9 yield. At 240 kg/day the arithmetic margin is ~178,600 ¢/day (payback ~18 days), robust to a raw value up to 200 ¢/kg (~135,400 ¢/day). That is an economically exploitable line, not a plausible margin.
- **Exact fix:** Recalibrate either `salePriceCentsPerKg` or the line's labour/energy so a well-run batch leaves a modest margin (as the `PROCESSING_LINES` comment at `:48-54` claims), or add a market/capacity constraint that limits daily register sales.
- **Positive regression:** A full-capacity day of canning then selling at the register yields a margin within a documented band (e.g. <= 2× cost).
- **Negative regression:** A spoiled or withdrawal-blocked lot still yields zero revenue.
- **Re-verified:** `src/farmbench/engine/value-added-processing.ts:82-104`, `:743-753`, `src/farmbench/tools/registry/markets.ts:215-231` (source-verified). Recomputed: 240 kg/day × (0.9 × 1,200 − 315.83 − 20) ≈ 178,600 ¢/day; payback on 3,200,000 ¢ ≈ 18 days. The margin shrinks to ≈ 96,000 ¢/day (payback ≈ 33 days) if NEW-01 is fixed (labour charged at 350 ¢/kg raw instead of 5.83), so calibrate after NEW-01. The price is shared by every processing-line report; a change here moves butter/cheese/curing economics too.

---

## F-CANNING-03 - Processing redirect points canning output at the lower-paying outlet

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/value-added-processing.ts:129-132`.
- **Why it matters:** Successful canning (and freezing) batches return `redirect: ['sell_direct']`, but direct is the outlet that caps at book value (F-CANNING-01). The hint steers the agent to worse economics.
- **Exact fix:** Redirect to `sell_product` for finished goods while `sell_direct` under-settles, or remove the redirect and let the agent choose.
- **Positive regression:** After a canning batch, the returned redirect names an outlet that pays the register.
- **Negative regression:** For a flower line (where direct is genuinely premium) the redirect is unchanged.
- **Re-verified:** `src/farmbench/tools/registry/value-added-processing.ts:129-132` returns `redirect: ['sell_direct']` for both `canning` and `freezing` (source-verified). The same description at `:104` steers every line to `sell_direct` first.

---

## F-CANNING-04 - `sell_product` first-lot selection blocks fresh lots behind spoiled ones

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:170-175`, `:203-214`, `:865-867`.
- **Why it matters:** A spoiled first lot makes the sale fail with `EXPIRED_PRODUCT` and no next tool, hiding fresh lots.
- **Exact fix:** Prefer unblocked lots or return the blocking lot id with `enablingTool: 'dispose_expired_finished_good'`.
- **Positive regression:** Spoiled + fresh lots: the fresh one sells and the skipped spoiled one is named.
- **Negative regression:** Only a spoiled lot: `EXPIRED_PRODUCT` with the enabling tool and no state change.
- **Correction (source-verified):** `sellFinishedGoodLot` never reads `lotId`/`lot_id` (`src/farmbench/tools/registry/markets.ts:844-867`), so a fresh lot cannot be targeted by id either; `sell_direct` has the same first-matching-lot selection (`src/farmbench/tools/registry/market-channels.ts:549-629`).
- **Improved fix:** add `lotId` support to `sellFinishedGoodLot`, prefer unblocked lots when none is named, and return the blocking lot id with `enablingTool: 'dispose_expired_finished_good'`. Regression: two lots, a named fresh `lotId` sells even though an older spoiled lot exists.

---

## F-CANNING-05 - Raw lot grade/quality is not propagated to the finished lot

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:844-850`.
- **Why it matters:** Equal-value raw lots of different grade produce identical `preserved` canning lots; only value carries quality.
- **Exact fix:** Derive and persist the output grade from source quality (never a caller grade), or document the deliberate omission.
- **Positive regression:** High-grade vs low-grade raw lots yield different documented finished grades.
- **Negative regression:** A caller `grade` is ignored and echoed.

---

## F-CANNING-06 - 365-day shelf life leaves the spoilage path unexercised in one season

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:89`, `:931-938`.
- **Why it matters:** With a 365-day life and a 365-day horizon, a lot produced on day d expires at or after the horizon end, so spoilage, the haircut, the spoilage alert and disposal are not exercised for canning in the fixed setup. The mechanic is correct but unproven for this line.
- **Exact fix:** None required; add a regression test that seeds a batch older than 365 days and asserts the haircut, alert and disposal.
- **Positive regression:** An artificially aged canning batch is spoiled, haircut, alerted and disposable.
- **Negative regression:** A fresh canning batch is untouched by the Night pass.
- **Re-verified:** `src/farmbench/engine/value-added-processing.ts:89`, `:925-938` - expiry is `now >= producedYearIndex*365 + producedDay + shelfLifeDays`; with producedDay ≥ 1 and a 365-day horizon the lot cannot expire inside one season (source-verified).

---

## F-CANNING-07 - Pending-expiry alert deadline ignores year rollover

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-alerts.ts:2016` vs `:1969-1974`.
- **Why it matters:** `deadlineDay = producedDay + shelfLifeDays` can exceed 365; `daysToExpiry` is correct, so the alert is internally inconsistent.
- **Exact fix:** Compute the deadline as an ordinal and convert to `{yearIndex, day}`.
- **Positive regression:** Produced day 350 → deadline day 350+365-normalised.
- **Negative regression:** Produced day 10 → same-year deadline.

---

## F-CANNING-08 - No idempotency guard on `process_value_added_batch`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:619-915`.
- **Why it matters:** Retried calls consume more raw lot and post again; bounded by capacity/stock, not a mint, but unsafe retry.
- **Exact fix:** Add an `idempotencyKey` or a same-day same-source-lot duplicate guard.
- **Positive regression:** Same key twice returns the first batch with no extra mutation.
- **Negative regression:** Different keys with capacity create two batches.

---

## F-CANNING-09 - Value-added invariants are shallow

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/state/invariants-extra.ts:846-880`.
- **Why it matters:** No batch-id uniqueness, sequence monotonicity, output-lot existence or spoiled-value consistency checks.
- **Exact fix:** Extend `assertValueAddedState`.
- **Positive regression:** A well-formed two-batch state passes.
- **Negative regression:** Duplicate batch ids or a dangling output lot throws.

---

## F-CANNING-10 - `sell_direct` schema admits `product_id` but the handler reads only `crop`/`cropId`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:421` vs `input-schema-fallbacks.ts` `COMMON_TOOL_ARG_KEYS`.
- **Why it matters:** A schema-following agent can pass `product_id` and get a silent empty-crop failure.
- **Exact fix:** Read product aliases as crop, or remove them from this tool's schema.
- **Positive regression:** `crop: 'processed_canning'` sells.
- **Negative regression:** Only `product_id` yields a `VALIDATION_ERROR` naming `crop`.
- **Correction (source-verified):** the failure is not silent. With only `product_id`, `crop` resolves to `''` (`src/farmbench/tools/registry/market-channels.ts:421`) and the handler returns `VALIDATION_ERROR` with `reason: 'channel does not accept this crop'` (`:486-500`). `sell_product` does read `product_id` (`src/farmbench/tools/registry/markets.ts:846-852`).

---

## F-CANNING-11 - Packaging shelf-life bonus is reachable but economically dominated (VF4 caveat not reproducible)

- **Severity:** Low
- **Evidence class:** source-verified (contradicts committed-artifact caveat)
- **Location:** `src/farmbench/tools/input-schema-fallbacks.ts:245-250`, `:1038`; `tools/registry/value-added-processing.ts:115`; `value-added-processing.ts:296`, `:750-752`, `:799-800`.
- **Why it matters:** `packaged` is admitted by the schemas and read by the handler; it costs 3 ¢/kg consumed for +7 days life with no price benefit.
- **Exact fix:** Add a packaging price/market benefit, or document it as shelf-life-only.
- **Positive regression:** `packaged: true` → `shelfLifeDays = 372` and a packaging cost.
- **Negative regression:** `packaged: false` → 365 days and no packaging cost.
- **Re-verified:** `src/farmbench/tools/input-schema-fallbacks.ts:245-250`, `:1038`; `src/farmbench/tools/registry/value-added-processing.ts:115`; `src/farmbench/engine/value-added-processing.ts:296`, `:750-752`, `:799-800` (source-verified). The prompt caveat is stale in current source.

---

## F-CANNING-12 - Prompt/premise drift: postharvest family and window

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/postharvest.ts:45-101`, `:162-177`, `:294-321`.
- **Why it matters:** `POSTHARVEST_LINES` has no canning and the 7-day window is a retention bound, not a batch gate.
- **Exact fix:** Documentation clarification in `lat.md/crop-operations.md` only.
- **Positive regression:** Assert the five postharvest ids and `canning` in `PROCESSING_LINES`.
- **Negative regression:** A graded lot older than 7 days still processes.
- **Re-verified:** `src/farmbench/engine/postharvest.ts:45-101` (five postharvest ids, no canning) and `:294-321` (window only prunes `processedKg` day keys) (source-verified).

---

## New findings (enhancement pass)

## NEW-01 - Labour rate is published per minute but charged per hour

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:305` (`VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25`) and `:743-748` (formula divides by 60); same pattern at `src/farmbench/engine/postharvest.ts:193`, `:527-532`.
- **Why it matters:** canning labour is charged at 5.83 ¢/kg raw instead of 350 ¢/kg at the documented per-minute rate, so its cost, book value and the F-CANNING-02 margin are all understated. `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800` (= 30 ¢/min, `src/farmbench/engine/direct-channels.ts:12`) matches `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30`, indicating the per-minute reading is intended.
- **Exact fix:** remove `/ 60` from both labour formulas (or rename both constants to `..._PER_HOUR` and re-document), then recalibrate `salePriceCentsPerKg`. Do not change only one caller.
- **Positive regression:** 60 kg consumed at 1 min/kg charges 1,500 ¢ at 25 ¢/min.
- **Negative regression:** the post-harvest band still charges 30 ¢/min and the two bands stay independent.

---

## Enhancement pass summary

Re-derived against current source on the fixed setup (seed 42, `standard` opening, 365-day horizon); runtime not re-probed.

| Disposition | Findings |
|---|---|
| Confirmed | F-CANNING-01, F-CANNING-02, F-CANNING-03, F-CANNING-05, F-CANNING-06, F-CANNING-07, F-CANNING-08, F-CANNING-09, F-CANNING-11, F-CANNING-12 |
| Corrected | F-CANNING-04 (scope), F-CANNING-10 (description) |
| Invalidated | none |
| Superseded | none |
| Needs-runtime | none |
| New | NEW-01 (Medium) |

Counts: **10 confirmed / 2 corrected / 0 invalidated / 1 new.**

Shared root causes: F-CANNING-01 is the same canonical direct-outlet book cap as F-BUTTER-01 and F-CHEESE-01; NEW-01 is shared by all four processing-line reports.
