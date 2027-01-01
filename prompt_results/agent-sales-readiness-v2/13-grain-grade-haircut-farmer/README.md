# Prompt: The grain-grade-haircut farmer

Runtime + source audit for `prompts/sales-prompts/13-grain-grade-haircut-farmer.md`, executed on 2026-12-28 against the current tree with fixed seed `--seed 1`.

## Implementation verdict (2026-12-30)

**Implemented and verified — every actionable finding (F-01 through F-08) is fixed and covered by a passing regression test or re-run probe.** F-09 remains the only blocked item: it is an environment-bound full-365-day simulation probe, not a code defect (4 engine ticks still take ~5.4 s each with validation disabled).

- **F-01:** `get_elevator_matrix` now grades and ranks destination quotes and prints the same settlement lines `settle_elevator` produces (US No. 2: 469,000 gross − 9,000 grade = 460,000; matrix = settle).
- **F-02:** `get_observation` ranks graded/marketable lots ahead of inert consumables, raises the sales-slice budget to 10,000 chars, and publishes `saleableLotsDropped` + `inventoryLookupTool: get_inventory`.
- **F-03:** `gradeDiscountFromPriceCents` and `qualityAdjustedPriceCents` share one rounding order; the settlement ticket derives gross from the raw quote and prints grade, value cap, storage, reputation, delivery, crop-dock and malting lines separately.
- **F-04:** zoned harvest uses the canonical `GRADE_DISCOUNTS` table (no hard-coded sample/high-moisture docks).
- **F-05:** every grain/oilseed drying path passes the crop's safe-moisture band, so corn dried to 14% becomes US No. 1.
- **F-06:** `buyerTerms` is in `SALES_SLICE_FLOOR`, so it survives the budgeted observation.
- **F-07:** wet `sell_spot` and `settle_elevator` publish the post-drying grade and drying-first saving.
- **F-08:** `ticketGradeDiscountCents` is wired into the settlement ticket and the `lat.md` payment-authority wording is corrected.

Full per-finding evidence is in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30) and [verification.md](verification.md#post-implementation-verification-2026-12-30).

## Original audit verdict (2026-12-28)

**Partially working — the grade haircut is live and reaches cash, but the pre-sale orientation and buyer comparison are not trustworthy.**

- **Works:** lot grade is formed, persisted and readable; `GRADE_DISCOUNTS` is one canonical table; `qualityAdjustedPriceCents` and `settledLotPriceCents` drive the real settlement price; `sell_spot` rejects caller pricing; `settle_elevator` reconciles its ticket to posted cash; drying improves grade and realized price.
- **Broken / misleading:** the observation truncates saleable lots to the first four ids and hides harvested grain lots; `get_elevator_matrix` ignores grade and overstates the settlement by the haircut (probe: 469,000 advertised vs 460,000 settled); the settlement ticket's printed `grade_discount` is back-solved from the payable price rather than the raw quote; `gradeDiscountFromPriceCents` is presentation-only, not the payment authority that `lat.md` claims; zoned harvest uses a divergent hard-coded dock; drying a high-moisture corn lot only regrades to US No. 2.
- **Blocker:** a full 1,460-tick dispatcher season was attempted but aborted — measured cost was ~2.75 s per engine tick (16 ticks = 44 s) and ~5 s per dispatcher phase; 1,460 ticks is ≈67 minutes even without dispatcher overhead. A fixed-seed 4-day/16-tick runtime probe plus a 60/120-day storage-aging helper probe was used instead and is disclosed in [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-grade-formation.md](02-grade-formation.md)
- [03-discount-helpers.md](03-discount-helpers.md)
- [04-buyer-quote.md](04-buyer-quote.md)
- [05-settlement-ticket.md](05-settlement-ticket.md)
- [06-competing-helper.md](06-competing-helper.md)
- [07-regrade-opportunity.md](07-regrade-opportunity.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence classes

- `source-verified` — file/symbol existence and caller-chain trace.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher/engine probes recorded in [verification.md](verification.md).

The original 2026-12-28 audit made no source changes. The 2026-12-30 implementation pass modified `src/`, `tests/` and the `lat.md/` references listed in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30); no catalog or config files were changed.

