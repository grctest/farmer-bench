# Findings and fixes - freezing line

Counts: **0 Critical, 2 High, 3 Medium, 6 Low** (11 findings). Source-verified unless labelled. Not runtime-probed.

---

## F-FREEZING-01 - Direct-channel finished-good sale is capped at book value

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:1100-1137`; `src/farmbench/engine/market-sale-paths.ts:633-700`; contrast `src/farmbench/tools/registry/markets.ts:215-231`.
- **Why it matters:** `sell_product` pays 1,500 ¢/kg; `sell_direct` pays `min(bookPerKg, register)` (~518 ¢/kg at an illustrative raw value). Same lot, ~3× difference. Contradicts `lat.md/crop-operations.md:98`.
- **Exact fix:** For finished goods skip the book-value cap in `settledLotPriceCents` and settle from the engine register, still applying channel premium, certification and counterparty terms.
- **Positive regression:** Sell equal quantities of one batch via both outlets on a zero-premium channel; assert equal per-kg prices.
- **Negative regression:** A caller price is ignored and echoed; an ordinary crop lot still hits the book cap.

---

## F-FREEZING-02 - Register price yields an extreme margin over processing cost

- **Severity:** High
- **Evidence class:** source-verified (arithmetic)
- **Location:** `src/farmbench/engine/value-added-processing.ts:105-127` (price 1,500, yield 0.97, energy 480, labour 6) versus `:743-753` and `tools/registry/markets.ts:215-231`.
- **Why it matters:** Cost is ~483 ¢/kg raw plus raw value while the finished good sells at 1,500 ¢/kg with 0.97 yield. At 300 kg/day the arithmetic margin is ~285,750 ¢/day (payback ~20 days), robust to a raw value up to 200 ¢/kg (~231,750 ¢/day).
- **Exact fix:** Recalibrate `salePriceCentsPerKg` or the line's labour/energy so a well-run batch leaves a modest margin (as the comment at `:48-54` claims), or add a daily register-sale constraint.
- **Positive regression:** A full-capacity day of freezing then selling at the register yields a margin within a documented band (e.g. <= 2× cost).
- **Negative regression:** A spoiled or withdrawal-blocked lot still yields zero revenue.

---

## F-FREEZING-03 - Processing redirect points freezing output at the lower-paying outlet

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/value-added-processing.ts:129-132`.
- **Why it matters:** Successful freezing (and canning) returns `redirect: ['sell_direct']`, the book-capped outlet (F-FREEZING-01).
- **Exact fix:** Redirect to `sell_product` for finished goods while `sell_direct` under-settles, or remove the redirect.
- **Positive regression:** After a freezing batch the redirect names an outlet that pays the register.
- **Negative regression:** For a flower line the redirect is unchanged.

---

## F-FREEZING-04 - `sell_product` first-lot selection blocks fresh lots behind spoiled ones

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:170-175`, `:203-214`, `:865-867`.
- **Why it matters:** A spoiled first lot makes the sale fail with `EXPIRED_PRODUCT` and no next tool.
- **Exact fix:** Prefer unblocked lots or return the blocking lot id with `enablingTool: 'dispose_expired_finished_good'`.
- **Positive regression:** Spoiled + fresh lots: the fresh one sells and the skipped spoiled one is named.
- **Negative regression:** Only a spoiled lot: `EXPIRED_PRODUCT` with the enabling tool and no state change.

---

## F-FREEZING-05 - Raw lot grade/quality is not propagated to the finished lot

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:844-850`.
- **Why it matters:** Equal-value raw lots of different grade produce identical `frozen` lots; only value carries quality.
- **Exact fix:** Derive and persist the output grade from source quality (never a caller grade), or document the omission.
- **Positive regression:** High-grade vs low-grade raw lots yield different documented finished grades.
- **Negative regression:** A caller `grade` is ignored and echoed.

---

## F-FREEZING-06 - Pending-expiry alert deadline ignores year rollover

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-alerts.ts:2016` vs `:1969-1974`.
- **Why it matters:** `deadlineDay = producedDay + shelfLifeDays` can exceed 365; `daysToExpiry` is correct, so the alert is internally inconsistent.
- **Exact fix:** Compute the deadline as an ordinal and convert to `{yearIndex, day}`.
- **Positive regression:** Produced day 300, 180-day life → deadline normalised into the next year.
- **Negative regression:** Produced day 10 → same-year deadline.

---

## F-FREEZING-07 - No idempotency guard on `process_value_added_batch`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:619-915`.
- **Why it matters:** Retried calls consume more raw lot and post again; bounded by capacity/stock, not a mint, but unsafe retry.
- **Exact fix:** Add an `idempotencyKey` or a same-day same-source-lot duplicate guard.
- **Positive regression:** Same key twice returns the first batch with no extra mutation.
- **Negative regression:** Different keys with capacity create two batches.

---

## F-FREEZING-08 - Value-added invariants are shallow

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/state/invariants-extra.ts:846-880`.
- **Why it matters:** No batch-id uniqueness, sequence monotonicity, output-lot existence or spoiled-value consistency checks.
- **Exact fix:** Extend `assertValueAddedState`.
- **Positive regression:** A well-formed two-batch state passes.
- **Negative regression:** Duplicate batch ids or a dangling output lot throws.

---

## F-FREEZING-09 - `sell_direct` schema admits `product_id` but the handler reads only `crop`/`cropId`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:421` vs `input-schema-fallbacks.ts` `COMMON_TOOL_ARG_KEYS`.
- **Why it matters:** A schema-following agent can pass `product_id` and get a silent empty-crop failure.
- **Exact fix:** Read product aliases as crop, or remove them from this tool's schema.
- **Positive regression:** `crop: 'processed_freezing'` sells.
- **Negative regression:** Only `product_id` yields a `VALIDATION_ERROR` naming `crop`.

---

## F-FREEZING-10 - Packaging shelf-life bonus is reachable but economically dominated (VF4 caveat not reproducible)

- **Severity:** Low
- **Evidence class:** source-verified (contradicts committed-artifact caveat)
- **Location:** `src/farmbench/tools/input-schema-fallbacks.ts:245-250`, `:1038`; `tools/registry/value-added-processing.ts:115`; `value-added-processing.ts:296`, `:750-752`, `:799-800`.
- **Why it matters:** `packaged` is admitted by the schemas and read by the handler; it costs 3 ¢/kg consumed for +7 days life with no price benefit.
- **Exact fix:** Add a packaging price/market benefit, or document it as shelf-life-only.
- **Positive regression:** `packaged: true` → `shelfLifeDays = 187` and a packaging cost.
- **Negative regression:** `packaged: false` → 180 days and no packaging cost.

---

## F-FREEZING-11 - Prompt/premise drift: postharvest family and window

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/postharvest.ts:45-101`, `:162-177`, `:294-321`.
- **Why it matters:** `POSTHARVEST_LINES` has no freezing and the 7-day window is a retention bound, not a batch gate.
- **Exact fix:** Documentation clarification in `lat.md/crop-operations.md` only.
- **Positive regression:** Assert the five postharvest ids and `freezing` in `PROCESSING_LINES`.
- **Negative regression:** A graded lot older than 7 days still processes.
