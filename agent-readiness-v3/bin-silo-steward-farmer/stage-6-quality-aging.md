# Stage 6 — Quality aging (stored-grade aging and settled sale value)

## Intended behavior (design)

`lat.md/crop-operations#Crop operations#Hauling and storage` and `lat.md/marketing-channels#Marketing channels#Elevator and freight` describe stored-quality aging, `advanceStoredCropQuality`, and grade-at-sale via `elevatorMoistureDisposition` and `gradeDiscountFromPriceCents`. A steward should see sound grain hold its grade and warm/wet grain lose grade/value by sale.

## What works now

- `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:409-452`) is live in the Night pass (`src/farmbench/engine/agronomy.ts:1051`): it ages stored lots by `storedDay`, computes `targetLoss` from storability, shrinks quantity/value to safe integers (`:442-443`), and regrades root lots via `regradedRootGrade` (`:444-445`).
- Settlement genuinely pays grade: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:104-172`) turns a lot's grade into a per-unit price using `GRADE_DISCOUNTS` (`:21-36`) and `qualityAdjustedPriceCents` (`:60-68`); `sell_spot`/`settle_elevator` use it (`src/farmbench/tools/registry/logistics.ts:673-706`, `markets.ts:442+`). Mycotoxin risk ≥50 forces `sample` grade (`logistics.ts:663-669`, `markets.ts:430-438`).
- `elevatorMoistureDisposition` (`src/farmbench/engine/elevator.ts:312-334`) is live in buyer ranking (`:447-451`); `sell_spot` rejects severe-moisture lots with `ELEVATOR_REJECTED` + a `dry_batch` recovery hint (`src/farmbench/tools/registry/markets.ts:354-377`).
- `elevatorSettlementCents`, `gradeDiscountTableCents`, `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:245-267,716-759`) are published helpers; the live ticket is built at `logistics.ts:861-872`.

## What is broken / missing now

- **BS-05 (Medium): grain stored-grade does not age.** `advanceStoredCropQuality` regrades **only** root weight lots (`isRootWeightLot`, `src/farmbench/engine/crop-quality.ts:439-446`). Grain lots (bu) are shrunk nightly by `applyStorageShrink`/`grainQualityDecayBu` in `src/farmbench/engine/market-system.ts:206-283` with **no grade change** — the grade is fixed at harvest. So "keeping grain sound until sale" preserves grade by default; only quantity decays. The only dynamic downgrade at sale is the mycotoxin `sample` path, which uses a fixed 20 C ambient and `wetHoldingHours` (`logistics.ts:663-669`), not a storage-days grade ladder.
- **BS-04 (cont.): dead grade helpers.** `binGradeAfterMixing` (`src/farmbench/engine/elevator.ts:663-680`) and `gradeDiscountTableCents`'s live path (the active rate is `gradeDiscountFromPriceCents`, `market-sale-paths.ts:47-53`) mean the elevator's own grade table is a published legacy lookup — consistent with `lat.md/marketing-channels#Elevator and freight` but a trap for an agent reading the doc.
- `gradeOnlyDiscountCents` is computed at `logistics.ts:793-800` but **not** deducted from cash (only `extraDockageCents` is, `:813-835`); the grade haircut reaches cash via the per-unit price, not the ticket line — the ticket even sets `gradeDiscountCents: 0` (`:866`). The result is correct cash but an observability mismatch between the displayed ticket and the math.

## Exact fixes

1. If time-based grain grade aging is intended, extend `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:409-452`) to apply a grain grade ladder from `storedDay`/`wetHoldingHours` and write `grade` for bu lots; cite it in `lat.md/crop-operations#Hauling and storage`. Otherwise, scope the doc to "roots regrade; grain shrinks only" so agents are not misled.
2. Wire `binGradeAfterMixing` (`src/farmbench/engine/elevator.ts:663-680`) into `effectiveGrade` at `src/farmbench/tools/registry/logistics.ts:669` so commingled storage downgrades grade as designed.
3. Make `buildSettlementTicket` at `logistics.ts:861-872` either carry the real `gradeDiscountCents` and deduct it, or document that grade is inside the unit price, so the visible ticket reconciles with cash.
