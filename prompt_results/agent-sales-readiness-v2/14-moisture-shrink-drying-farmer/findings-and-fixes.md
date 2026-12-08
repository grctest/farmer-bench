# Findings and fixes - 14 moisture-shrink-drying

Ranked. Counts: **Critical 0, High 0, Medium 2, Low 3**.

---

## F14-1 - `moistureDiscountCents` has no settlement caller

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/harvest.ts:300`; only caller
  `moistureSettlementPreview` (`harvest.ts:1031`) -> `observe-views.ts:819` and
  `tools/registry/logistics.ts:1863`.
- **Re-verified:** `src/farmbench/engine/harvest.ts:300,1031`;
  `src/farmbench/engine/observe-views.ts:819`;
  `src/farmbench/tools/registry/logistics.ts:1863,2081` (source-verified). No
  settlement caller exists.
- **Why it matters:** The documented per-point moisture discount never reduces
  cash; the agent may plan around a number that is purely informational. Actual
  wet-grain money comes from scale shrink, drying fees and the barley dock.
- **Exact fix:** Either route `moistureDiscountCents` into `sell_spot`'s price
  (once, beside shrink) or relabel it explicitly as a preview and remove it from
  any decision path. Do not keep a published discount that never settles.
- **Fix assessment: Needs improvement.** The "route into `sell_spot`" option
  would double-count moisture: the sale already applies scale shrink, a drying
  fee and (for barley) the moisture dock (`markets-tool-sell-spot.ts:520-564`;
  `market-sale-paths.ts:658-660`), and the helper's own contract says it must
  not be double-counted against cash (`harvest.ts:1014-1019`). Prefer the
  relabel/remove option; if a cash link is ever wanted, it must replace one of
  the existing moisture charges, not add to them.
  - Negative regression to add: a 20% moisture barley lot's cash proceeds are
    unchanged before/after any relabel (no second per-point deduction).
- **Regression scenarios:**
  - Positive: a 20% moisture lot's preview discount is visible and, if wired,
    equals the cash reduction on the sale receipt.
  - Negative: a dry lot (<=15.5%) shows zero discount and pays full quote.

## F14-2 - `drydownMoisture` is display-only

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/harvest.ts:250`, called only at
  `harvest.ts:1036`.
- **Re-verified:** `src/farmbench/engine/harvest.ts:250,1036`; no other caller
  (grep `drydownMoisture`) (source-verified).
- **Why it matters:** It is a projection, not a state writer; treating it as the
  lot's moisture would misprice shrink. The lot's real moisture is
  `settledHarvestMoisturePct` (`crop-completion-harvest.ts:1332`).
- **Exact fix:** Keep it preview-only but name it so (`projectedMoisturePct`
  already does in observation), and ensure no settlement reads it. Add a test
  asserting settlement reads `lot.moisturePct`.
- **Regression scenarios:**
  - Positive: projected moisture differs from lot moisture and the sale still
    uses the lot value.
  - Negative: no import of `drydownMoisture` exists in a settlement module.

## F14-3 (Medium -> Low) - `settlementTicketForLot` is unreachable

- **Severity:** Medium -> **Low** (internal dead export, not on the public API surface)
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/elevator.ts:1034`
- **Re-verified:** `src/farmbench/engine/elevator.ts:1034` (source-verified). It
  has no caller in `src/` or `tests/` and is not re-exported by
  `public/engine-markets.ts:30-42`. Same root cause as F13-1 in the sibling
  `13-grain-grade-haircut-farmer` report - fix once, not per report.
- **Why it matters:** The only lot-to-ticket builder (which would put shrink and
  drying on named lines) has no caller; ticket reconciliation is only reachable
  by hand-building the input.
- **Exact fix:** Wire it into the elevator/co-op scale-ticket handler
  (`tools/registry/community.ts:685-696`, `:1047-1058`) or delete it.
- **Fix assessment: Needs improvement.** The ticket paths already embed the grade
  haircut in the per-bushel price (`community.ts:704-709`, `:1066-1071`), so
  wiring `settlementTicketForLot` as-is would double-apply it
  (`market-sale-paths.ts:345-347`). Either delete it, or make it the single
  builder that replaces the existing price derivation. Shrink and drying are
  already passed to `buildSettlementTicket` by those handlers.
  - Negative regression to add: the co-op/elevator ticket net is identical
    before and after for a `sample` lot (no second 15% haircut).
- **Regression scenarios:**
  - Positive: an elevator sale returns a ticket whose lines sum to the posted
    net.
  - Negative: a replay of the same ticket id does not double-post (idempotency
    via `elevatorSettlementTicketId`, `elevator.ts:1252`).

## F14-4 - Stale reference: `grainGradeAfterDrying` is not in `drying.ts`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** defined `src/farmbench/engine/crop-quality.ts:2756`,
  imported by `drying.ts:11`; re-consumed at `storage.ts:960`.
- **Re-verified:** `src/farmbench/engine/crop-quality.ts:2756`;
  `src/farmbench/engine/drying.ts:11,491,1778`;
  `src/farmbench/tools/registry/storage.ts:6,960,1165` (source-verified).
- **Why it matters:** Sends a reviewer to the wrong module.
- **Exact fix:** Update the prompt/lat citation to `crop-quality.ts#grainGradeAfterDrying`.
- **Regression scenarios:**
  - Positive: grep resolves the sole definition to crop-quality.ts.
  - Negative: no duplicate definition exists in drying.ts.

## F14-5 - `estimateDrying` hours ignore the configured dryer capacity

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/drying.ts:164-166`
  (`quantityBu / PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`) vs
  `planDryerBatch` which uses `dryer.capacityBuPerHour` (`drying.ts:742-751`).
- **Re-verified:** `src/farmbench/engine/drying.ts:164-166` vs `:742-751`
  (source-verified). `storage.ts` displays the plan's capacity
  (`storage.ts:1056`) while `dryGrainLot` records the estimate's hours, so the
  two numbers appear side by side in one result.
- **Why it matters:** The agent-visible estimate can report a different drying time
  than the batch that actually runs on a persisted dryer.
- **Exact fix:** Thread the configured capacity into `estimateDrying` (or have
  the tool display `planDryerBatch` hours) so the preview matches execution.
- **Regression scenarios:**
  - Positive: with a 250 bu/h dryer the estimate and plan report the same hours.
  - Negative: default capacity still reproduces the legacy estimate.

## New findings (enhancement pass)

## NEW-01 - `get_spot_quote` claims the exact settlement chain but omits shrink, drying fee and the severe-moisture gate

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/quotes.ts:110-111`
  (description: "exact engine pricing chain used at settlement") and
  `:129-133` (`spotQuoteForLot` only), versus
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:482-506` (severe gate),
  `:520-552` (drying fee and scale shrink) and
  `src/farmbench/engine/markets.ts:950-954` (fee subtracted from proceeds).
- **Why it matters:** The pre-sale quote tool returns only the grade/standing
  unit price. For a wet lot, the cash actually received is
  `shrink-adjusted bushels * price - drying fee`, so the "exact" quote can
  materially overstate proceeds, and a lot above the severe gate is rejected
  despite showing a positive quote. `buildObservation` has the same gap: it
  publishes a moisture preview but no shrink/fee (this report's stage 1).
- **Exact fix:** In `get_spot_quote` (and the sales slice), compute shrink and
  drying fee from the same catalog grain profile the sale uses and return
  `paidQuantityBu`, `dryingFeeCents`, `netProceedsCents` plus the severe-gate
  disposition; or correct the description to say it is a unit-price quote only.
- **Regression scenarios:**
  - Positive: for a wet lot, `get_spot_quote`'s net proceeds equal the cash
    posted by `sell_spot` for the same lot on the same day.
  - Negative: a dry `US No. 1` lot's quote is unchanged (zero shrink/fee), and
    a lot above the severe gate reports the same `ELEVATOR_REJECTED` descriptor
    as the sale instead of a positive quote.

## NEW-02 - Buyer-terms moisture discount only affects haul ranking, never settlement

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/logistics.ts:330-351`
  (`engineBuyerTermsOverrides` reads `marketSalePaths.buyerTermsOverrides`),
  `:489-535` (feeds `elevatorBuyerAlternatives`) and
  `src/farmbench/engine/elevator.ts:634-637` (`discountCents` reduces the
  ranked `netRevenueCents`). The settlement path
  (`markets-tool-sell-spot.ts:607-650`) never reads
  `moistureDiscountCentsPerPoint`.
- **Why it matters:** `buyerTermsOverrides` is persisted state, but the only
  consumer is the destination-ranking estimate. If a discount is configured, the
  ranked offer is pessimistic (or the settlement overpays) and the agent cannot
  reconcile the two numbers. The stage-3 document calls this a "money-moving
  moisture charge"; it is not.
- **Exact fix:** Either apply the per-buyer moisture discount in the settlement
  price for the chosen destination, or drop it from `ElevatorBuyerTerms` and
  the ranking so the offer matches settlement. Do not keep a persisted term
  that only one readout honours.
- **Regression scenarios:**
  - Positive: with a non-zero override, the chosen destination's ranked net
    equals the settled net for the same lot and buyer.
  - Negative: with no override, ranking and settlement are unchanged.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F14-1 | Confirmed (preview-only, no cash caller). Fix needs improvement: wiring it into `sell_spot` would double-count moisture against shrink + drying + dock. |
| F14-2 | Confirmed: `drydownMoisture` is display-only. |
| F14-3 | Corrected: Medium -> Low; internal dead export, not public; duplicate of F13-1. Fix needs improvement (double-applies the grade haircut). |
| F14-4 | Confirmed: `grainGradeAfterDrying` lives in `crop-quality.ts:2756`. |
| F14-5 | Confirmed: estimate hours use a provisional capacity while the plan uses the persisted dryer. |
| NEW-01 | New: Medium - pre-sale quote omits shrink/drying/severe gate despite claiming the exact settlement chain. |
| NEW-02 | New: Low - buyer-terms moisture discount is ranking-only. |

Counts: **confirmed 4, corrected 1, invalidated 0, new 2**.
Runtime status: dry-vs-wet realized P&L and per-crop shrink remain
**needs-runtime** (not re-probed; no dispatcher probe authorized).
