# Findings and fixes - 13 grain-grade-haircut

Ranked Critical / High / Medium / Low. Counts: **Critical 0, High 0, Medium 2, Low 3**.

---

## F13-1 - `settlementTicketForLot` is published but never called

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/elevator.ts:1034`
  (`settlementTicketForLot`)
- **Why it matters:** It is the only helper that builds a full line-item
  settlement ticket from a lot, including the grade-discount line via
  `gradeDiscountFromPriceCents` (`:1067`). With no caller, the advertised
  lot-to-ticket route is not an implemented loop; only hand-built
  `SettlementTicketInput` reaches `buildSettlementTicket`.
- **Exact fix:** Either wire it into the elevator settlement tool
  (`tools/registry/community.ts` scale-ticket path already computes shrink and
  drying at `:685-696` and `:1047-1058`) so one call produces the ticket, or
  delete it and its export. Do not leave a documented helper unreachable.
- **Regression scenarios:**
  - Positive: sell a graded wet lot at the elevator; assert the returned ticket
    has a `grade_discount` line and `netCents` equals the cash posted.
  - Negative: a lot with no grade returns `failClosed` grade `sample` and the
    ticket net is not above the quoted payable.

## F13-2 - Prompt/code stale reference: `sell_spot` is not in `tools/registry/markets.ts`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** actual definition
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:126`;
  `src/farmbench/tools/registry/markets.ts` has no `sell_spot`.
- **Why it matters:** Doc/prompt drift sends an agent or auditor to the wrong
  file and hides the real handler.
- **Exact fix:** Update the reference to
  `tools/registry/markets-tool-sell-spot.ts#sell_spot` (and any lat.md citation
  that repeats the old path).
- **Regression scenarios:**
  - Positive: `rg "name: 'sell_spot'" src/farmbench/tools` resolves to
    `markets-tool-sell-spot.ts`.
  - Negative: no `sell_spot` definition remains in `markets.ts`.

## F13-3 - `gradeDiscountCents` names two different functions with different return meanings

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/market-sale-paths.ts:394`
  (alias of `gradeDiscountFromPriceCents` -> returns **cents**) and
  `src/farmbench/engine/elevator.ts:348` (alias of `gradeDiscountTableCents`
  -> returns the **discount rate**, e.g. 0.15).
- **Why it matters:** An import from the wrong module silently multiplies a
  rate where cents are expected (or vice versa), which can zero or inflate a
  ticket line. The names are identical, so type checking cannot catch it.
- **Exact fix:** Rename the elevator alias to `gradeDiscountRateFor` (or similar)
  and update its callers; keep one `gradeDiscountCents` meaning.
- **Regression scenarios:**
  - Positive: a `sample` grade at 1000c/unit returns 150 (rate) from the rate
    helper and 150 * qty (cents) from the cents helper, asserted separately.
  - Negative: importing `gradeDiscountCents` from either module no longer
    compiles to an ambiguous use.

## F13-4 - Observation discount rate can disagree with the authoritative quote

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/observe-views.ts:797-798`
  (`canonicalGradeDiscountRate(quality.grade)`) vs `:823` (`spotQuoteForLot`,
  which uses `effectiveGradeForLot`, `markets.ts:785`).
- **Why it matters:** For a lot capped to `sample` by mycotoxin/refusal/bruise,
  the observation can show the stored grade's 0% rate beside a sample-priced
  quote, misleading the agent's pre-sale decision.
- **Exact fix:** Compute `gradeDiscountRate` from
  `effectiveGradeForLot(lot)` so the displayed rate matches the quote.
- **Regression scenarios:**
  - Positive: a wet held lot with effective grade `sample` shows
    `gradeDiscountRate` 0.15 and a matching quote.
  - Negative: a clean `US No. 1` lot still shows 0.

## F13-5 - `harvestGrade` does not consider protein

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/harvest.ts:275-297`
- **Why it matters:** For the quality-band lens the base grade ignores protein;
  protein only affects barley through the separate `maltingGrade` branch
  (`crop-completion-harvest.ts:773`). Non-malting lots cannot be priced on
  protein through grade.
- **Exact fix:** If protein is meant to move grade for barley/wheat, fold it
  into `harvestGradeForCrop` inputs explicitly; otherwise document that protein
  is advisory outside the malting band.
- **Regression scenarios:**
  - Positive: high-protein barley still grades malting when in band.
  - Negative: low-protein barley outside the band falls to feed without
    changing `US No. 1` test-weight grading for non-barley crops.
