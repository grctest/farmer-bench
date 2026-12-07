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

---

## F-BUTTER-02 - `sell_product` first-lot selection blocks fresh lots behind spoiled ones

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:170-175`, `:203-214`, `:865-867`.
- **Why it matters:** A spoiled older butter lot makes `sell_product` return `EXPIRED_PRODUCT` with no next tool, hiding the fresh lot.
- **Exact fix:** Prefer unblocked lots or return the blocking lot id with `enablingTool: 'dispose_expired_finished_good'`.
- **Positive regression:** Spoiled + fresh lots; the fresh one sells and the skipped spoiled one is named.
- **Negative regression:** Only a spoiled lot; `EXPIRED_PRODUCT` with the enabling tool and no state change.

---

## F-BUTTER-03 - Raw lot grade/quality is not propagated to the finished lot

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:844-850`.
- **Why it matters:** Equal-value raw lots of different grade produce identical `artisan` butter; only value carries quality.
- **Exact fix:** Derive and persist the output grade from source quality (no caller grade); or document the deliberate omission.
- **Positive regression:** High-grade vs low-grade raw lots yield different documented finished grades.
- **Negative regression:** A caller `grade` is ignored and echoed.

---

## F-BUTTER-04 - Pending-expiry alert deadline ignores year rollover

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe-alerts.ts:2016` vs `:1969-1974`.
- **Why it matters:** A late-year batch reports an impossible deadline day (>365) while `daysToExpiry` is correct.
- **Exact fix:** Compute the deadline as an ordinal and convert back to `{yearIndex, day}`.
- **Positive regression:** Produced day 350, 45-day life → deadline day 30 of next year.
- **Negative regression:** Produced day 10 → same-year deadline.

---

## F-BUTTER-05 - Prompt/premise drift: postharvest family and window

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/postharvest.ts:45-101`, `:162-177`, `:294-321`.
- **Why it matters:** `POSTHARVEST_LINES` has no butter and the 7-day window is a retention bound, not a batch gate.
- **Exact fix:** Documentation clarification in `lat.md/crop-operations.md` only.
- **Positive regression:** Assert the five postharvest ids and `butter` in `PROCESSING_LINES`.
- **Negative regression:** A graded lot older than 7 days still processes.

---

## F-BUTTER-06 - No idempotency guard on `process_value_added_batch`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:619-915`.
- **Why it matters:** Retried calls consume more raw lot and post again; bounded, not a mint, but unsafe retry.
- **Exact fix:** Add an `idempotencyKey` or a same-day same-source-lot duplicate guard.
- **Positive regression:** Same key twice returns the first batch with no extra mutation.
- **Negative regression:** Different keys with capacity create two batches.

---

## F-BUTTER-07 - Value-added invariants are shallow

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/state/invariants-extra.ts:846-880`.
- **Why it matters:** No batch-id uniqueness, sequence monotonicity, output-lot existence or spoiled-value consistency checks.
- **Exact fix:** Extend `assertValueAddedState`.
- **Positive regression:** A well-formed two-batch state passes.
- **Negative regression:** Duplicate batch ids or a dangling output lot throws.

---

## F-BUTTER-08 - `sell_direct` schema admits `product_id` but the handler reads only `crop`/`cropId`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:421` vs `input-schema-fallbacks.ts` `COMMON_TOOL_ARG_KEYS`.
- **Why it matters:** A schema-following agent can pass `product_id` and get a silent empty-crop failure.
- **Exact fix:** Read product aliases as crop, or remove them from this tool's schema.
- **Positive regression:** `crop: 'processed_butter'` sells.
- **Negative regression:** Only `product_id` yields a `VALIDATION_ERROR` naming `crop`.

---

## F-BUTTER-09 - Packaging shelf-life bonus is reachable but economically dominated (VF4 caveat not reproducible)

- **Severity:** Low
- **Evidence class:** source-verified (contradicts committed-artifact caveat)
- **Location:** `src/farmbench/tools/input-schema-fallbacks.ts:245-250`, `:1038`; `tools/registry/value-added-processing.ts:115`; `value-added-processing.ts:296`, `:750-752`, `:799-800`.
- **Why it matters:** `packaged` is admitted by the schemas and read by the handler, so it is reachable; it costs 3 ¢/kg consumed for +7 days shelf life with no price benefit.
- **Exact fix:** Add a packaging price/market benefit, or document it as shelf-life-only.
- **Positive regression:** `packaged: true` → `shelfLifeDays = 52` (45+7) and a packaging cost.
- **Negative regression:** `packaged: false` → 45 days and no packaging cost.
