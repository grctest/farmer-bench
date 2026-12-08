# Findings and fixes - 13 grain-grade-haircut

Ranked Critical / High / Medium / Low. Counts: **Critical 0, High 0, Medium 2, Low 3**.

---

## F13-1 (Medium -> Low) - `settlementTicketForLot` is exported but never called

- **Severity:** Medium -> **Low** (it is not on the public API surface, so no agent-facing route is advertised; it is dead internal code)
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/elevator.ts:1034`
  (`settlementTicketForLot`)
- **Re-verified:** `src/farmbench/engine/elevator.ts:1034` (source-verified).
  Corrected scope: the helper is exported from the module but is **not**
  re-exported by any public facet - `src/farmbench/public/engine-markets.ts:30-42`
  lists the elevator helpers and does not include it - and it has no caller in
  `src/` or `tests/` (grep `settlementTicketForLot`). It is dead internal code,
  not a published tool route.
- **Why it matters:** It is the only helper that builds a full line-item
  settlement ticket from a lot, including the grade-discount line via
  `gradeDiscountFromPriceCents` (`:1067`). With no caller, the advertised
  lot-to-ticket route is not an implemented loop; only hand-built
  `SettlementTicketInput` reaches `buildSettlementTicket`.
- **Exact fix:** Either wire it into the elevator settlement tool
  (`tools/registry/community.ts` scale-ticket path already computes shrink and
  drying at `:685-696` and `:1047-1058`) so one call produces the ticket, or
  delete it and its export. Do not leave a documented helper unreachable.
- **Fix assessment: Needs improvement / wrong target as written.** Both elevator
  ticket paths already price the grade haircut into the per-bushel price before
  building the ticket (`tools/registry/community.ts:704-709` and
  `:1066-1071` pass no `gradeDiscountCents`; the haircut is inside
  `quotedPrice`/`saleUnitPriceCents`). Wiring `settlementTicketForLot` as-is
  would add `gradeDiscountFromPriceCents` on top and double-apply the haircut -
  the exact reason `salePathSettlementCents`/`deferredPaymentDay` were deleted
  (`src/farmbench/engine/market-sale-paths.ts:345-347`).
- **Improved fix:** Either delete `settlementTicketForLot` and its export, or
  make it the *single* ticket builder: it must own the price derivation
  (replace the existing `quotedPrice`/`saleUnitPriceCents` computation in
  community.ts), not add a second discount line on top. If kept, add a contract
  test that the ticket net equals the cash posted by the same sale.
- **Regression scenarios:**
  - Positive: sell a graded wet lot at the elevator; assert the returned ticket
    has a `grade_discount` line and `netCents` equals the cash posted.
  - Negative: a lot with no grade returns `failClosed` grade `sample` and the
    ticket net is not above the quoted payable.
  - Negative (double-apply guard): the co-op/elevator ticket net before and
    after the change is identical for a `sample` lot (no second 15% haircut).

## F13-2 - Prompt/code stale reference: `sell_spot` is not in `tools/registry/markets.ts`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** actual definition
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:126`;
  `src/farmbench/tools/registry/markets.ts` has no `sell_spot`.
- **Re-verified:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:126`
  (`name: 'sell_spot'`, `action: 'sell_spot'`, domain `markets`, phase `E`)
  (source-verified). `markets.ts` only imports `effectiveGradeForLot`
  (`markets.ts:24`) and references the tool name in prose/redirects; it defines
  no `sell_spot` entry.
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
- **Re-verified:** `src/farmbench/engine/market-sale-paths.ts:394` and
  `src/farmbench/engine/elevator.ts:348` (source-verified). Additional scope:
  the **public** barrel re-exports only the elevator rate version under the
  `gradeDiscountCents` name (`src/farmbench/public/engine-markets.ts:39-42` ->
  `elevator.ts:348`), so an external consumer asking for "cents" receives a
  rate. `market-sale-paths.ts:394` is internal-only (not re-exported by any
  public facet). The collision is already worked around in tests by aliasing
  both imports (`tests/unit/engine/extended-systems-acceptance.test.ts:47,96`).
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
- **Re-verified:** `src/farmbench/engine/observe-views.ts:797-798` vs `:823`;
  `src/farmbench/engine/markets.ts:785`; `src/farmbench/engine/drying.ts:970`
  (source-verified). Additional scope: `netQuoteCentsPerUnit`
  (`observe-views.ts:799-804`) is also computed from the raw stored grade's
  rate, so both the displayed rate and the non-authoritative net quote can
  disagree with `spotQuoteCentsPerUnit` for a mycotoxin/refusal/bruise-capped
  lot.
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
- **Re-verified:** `src/farmbench/engine/harvest.ts:275-297` (only moisture and
  test weight are read); callers `src/farmbench/engine/crop-zones.ts:1123` and
  `src/farmbench/engine/crop-quality.ts:2689` (`harvestGradeForCrop`). Protein
  enters only through the barley malting branch
  (`crop-completion-harvest.ts:759-789`) and `cropQualityRefusal` for a
  `malting` grade (`crop-quality.ts:2321-2349`) (source-verified). This is a
  documented design boundary, not a broken mechanic; Low is appropriate.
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

## New findings (enhancement pass)

## NEW-01 - Pre-sale "authoritative" spot quote bypasses the canonical buyer-standing authority

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/markets.ts:786`
  (`getReputationScore(state, buyerId)` inside `spotQuoteForLot`), versus
  `src/farmbench/engine/buyer-standing.ts:100-136` (`getBuyerStanding`) and
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:648-649`
  (`counterpartyScore: destStanding.score`,
  `deliveryMissPenaltyCents: destStanding.deliveryMissPenaltyCents`).
- **Why it matters:** `buyer-standing.ts:1-8` declares `getBuyerStanding` the
  single standing read for every priced outlet, but `spotQuoteForLot` - the
  quote the observation publishes as authoritative
  (`observe-views.ts:823,855`) - uses the raw reputation score instead. It
  therefore omits the delivery-standing blend, the regulator-compliance factor
  and the delivery-miss penalty that `sell_spot` actually prices with. After a
  missed delivery window or a regulator penalty, the observation can show a
  spot quote (and a `buyerStandingMultiplier` at `observe-views.ts:785-787`
  that *does* use `getBuyerStanding`) that disagree with each other and with
  settlement. A second, smaller inconsistency in the same block:
  `netQuoteCentsPerUnit` floors at 1 cent (`observe-views.ts:799-804`) even
  when the crop has no market price and `spotQuoteForLot` returns 0
  (`markets.ts:816-831`).
- **Exact fix:** Have `spotQuoteForLot` derive its counterparty terms from
  `getBuyerStanding` (score and delivery-miss penalty) and pass the penalty
  into `settledLotPriceCents`; derive the observation's `netQuoteCentsPerUnit`
  from that same quote (or drop the duplicate field); return 0 rather than 1
  when the base market price is 0.
- **Regression scenarios:**
  - Positive: record a delivery miss, then assert the observation
    `spotQuoteCentsPerUnit` equals the per-unit price `sell_spot` settles at
    for the same lot and buyer.
  - Negative: at neutral reputation with no delivery history and no regulator
    penalty, the quote is unchanged (multiplier exactly 1), and a zero-price
    crop still shows a 0 quote, not 1 cent.
- **Cross-report note:** this is the same "fragmented price authority" family
  as the `settledLotPriceCents` theme (synthesis RC5 / cross-report conflict
  #5); a fix must be made once in the shared quote reader, not per outlet.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F13-1 | Corrected: Medium -> Low; "published" -> internal module export, no caller in src/ or tests/. Fix needs improvement (wiring as-is would double-apply the grade haircut). |
| F13-2 | Confirmed: `sell_spot` at `markets-tool-sell-spot.ts:126`; absent from `markets.ts`. |
| F13-3 | Confirmed and extended: public barrel exposes the elevator rate version under a cents name; tests already alias both. |
| F13-4 | Confirmed and extended: `netQuoteCentsPerUnit` also uses the raw stored grade. |
| F13-5 | Confirmed as a Low design boundary (protein only feeds the barley malting branch). |
| NEW-01 | New: Medium quote-authority drift between observation and settlement standing. |

Counts: **confirmed 4, corrected 1, invalidated 0, new 1**.
Runtime status: the 365-day realized P&L magnitude remains **needs-runtime**
(not re-probed; no dispatcher probe authorized).
