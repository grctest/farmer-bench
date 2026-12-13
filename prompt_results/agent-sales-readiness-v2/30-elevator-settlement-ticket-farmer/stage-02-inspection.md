# Stage 2 - Inspection

**Question:** does `inspectionDefectReveal` fire on a defective lot and change the grade the elevator sees?

## What works (source-verified)

- `inspectionDefectReveal` (`src/farmbench/engine/elevator.ts:779-837`) is a seeded receiving sample: a defect rate from moisture above 15%, wet holding over 48 h and cracked share, capped at 0.5, drawn from the isolated `events` stream with key `inspection_defect:<lotId>` at the current day, so the same run/day/lot replays exactly.
- The settle handler calls it **before** grade resolution (`src/farmbench/tools/registry/logistics.ts:1724-1750`). A revealed defect steps the effective grade down `BIN_GRADE_LADDER` and `inspectionDockageCents` is deducted from sale proceeds with its own balanced ledger entry (`logistics.ts:1871`, `:1895-1907`, `:1925-1944`).
- The dockage is priced at `INSPECTION_DEFECT_DOCKAGE_SHARE = 0.02` of load value (`elevator.ts:763`, `:829-835`) and a persisted `INSPECTION_DEFECT` notice is written (`logistics.ts:2030-2044`).
- Inspection runs unconditionally at settlement; the `inspect` argument only controls whether the detail is echoed in the result (`logistics.ts:1419`, `:2124-2131`).
- The dispatcher supplies the run seed to the tool context (`src/farmbench/runner/dispatcher.ts:1464`), so the draw is run-seeded rather than a constant in production.
- The read-only `quote_elevator_inspection` uses the same helper (`logistics.ts:2272-2284`) and publishes `defectRate`, `dockageShare`, `expectedDockageCents` and `inspectionRequired: true`, without revealing the draw outcome.

## What is broken or missing for an agent

1. **A reveal can *raise* the price (F30-01).** The downgrade uses `BIN_GRADE_LADDER` = `['US No. 1', 'US No. 2', 'US No. 3', 'sample']` (`elevator.ts:839-869`; applied at `logistics.ts:1740-1750`). Any grade outside that four-step ladder maps to `sample` (15% haircut). For `heat_damaged` (30%), `smoke_damaged` (35%), `sprout_damaged` (25%), `C` (28%) or `processing` (60%) - all in the canonical table (`src/farmbench/engine/grade-discounts.ts:21-65`) - "downgrade to sample" is a price **increase**. At the Night pass the same helper persists the raised grade on the lot (`src/farmbench/engine/market-system.ts:714-727`) before settlement ever runs.
2. **The revealed defect is not consumed by the malting spec decision (F30-06).** The malting branch keys on `lot.grade` (`logistics.ts:1821-1846`), not on the post-inspection `effectiveGrade`. A revealed defect can therefore lower the base quote and still leave the malting contract premium in force; the same is true of a bin-mixing downgrade.
3. **Quote and settlement inspect different inputs.** The quote uses the raw market price and delivered quantity (`logistics.ts:2272-2276`), while settlement uses the destination-realized price and paid (post-shrink) quantity (`logistics.ts:1728-1737`). `expectedDockageCents` is an expectation (`× defectRate`), not the realized dockage (`× 1` when revealed), so the two numbers are not comparable even on the same lot.
4. **`inspect` is echoed as ignored although it changes the response (F30-15).** `ignoredArgs` always lists `inspect` when supplied (`logistics.ts:2093`), while `inspect: true` is what surfaces the defect detail when the draw does not reveal (`:2124-2131`). The contract says ignored, the behaviour says honoured for disclosure.

## How to fix

- Make the ladder monotone by discount: compute the candidate grade's canonical haircut and only move when `candidateDiscount > currentDiscount` (or sort the canonical table by discount and step to the next strictly worse entry). Apply the same fix to `settlementGradeAfterStorage`.
- Resolve malting specs from the post-inspection/post-mixing grade (`effectiveGrade === 'malting'`) instead of `lot.grade`, or explicitly refuse the malting branch when `effectiveGrade` was downgraded and record the reason.
- Align the quote with settlement: quote `paidQuantityBu` and the same realized price, or label the quote as an upper-bound estimate.
- Remove `inspect` from `ignoredArgs` and document it as a disclosure flag (or drop the flag and always echo the detail).

## Evidence

- Source symbols: `inspectionDefectReveal`, `BIN_GRADE_LADDER`, `binGradeAfterMixing`, `maltingBarleySettlementCents`.
- Live-caller chain: `settle_elevator` (`logistics.ts:1411`) -> `inspectionDefectReveal` (`:1728`) -> `binGradeAfterMixing` (`:1739`) -> `settledLotPriceCents` (`:1754`) -> `sellSpotLot` (`:1904`).
- No dispatcher probe was run; the reveal is source-traced, not observed at runtime.
