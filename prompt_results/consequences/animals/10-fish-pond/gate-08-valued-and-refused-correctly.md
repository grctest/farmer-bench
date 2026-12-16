# Gate 8 - Valued and refused correctly

Prompt `10-fish-pond` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Outlets**: `sell_fish` is the sole lawful fish outlet; harvest mints the lot through a work
  order.
- **Gate**: `src/farmbench/tools/registry/crop-animal-expansion.ts` `sell_fish` calls
  `src/farmbench/engine/lender.ts#fishLienSaleGuard` over pledged applications and inventory
  before `sellFish`; `src/farmbench/engine/animal-enterprises.ts#fishLotConsumptionBlock` applies
  the shared lot safety gate and refuses grade-C fish lots (`UNSOUND_LOT`).
- **Refusal codes**: `DEAD_FISH_NOT_SALEABLE`, `INSUFFICIENT_INVENTORY`, `INVALID_QUANTITY`
  (and `SALE_REQUIRES_LIEN_RELEASE` from the tool).
- **Grade/pricing**: `fishGrade` at harvest from pond health thresholds
  (`FISH_GRADE_HEALTH_THRESHOLDS`: A >= 85, B >= 70, else C), immature harvest capped at B/C,
  `FISH_GRADE_MULTIPLIER`, and `settledLotPriceCents` (book value is a cost basis; payable is the
  lower of book and graded quote).
- **Caller labels**: no caller grade/price is read.
- **Gaps**: engine-level lien bypass (FP-01); dead-lot guard not backed by persisted state (FP-02).

Result: **PASS with caveat**.
