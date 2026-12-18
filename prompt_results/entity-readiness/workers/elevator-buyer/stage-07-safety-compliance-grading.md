# Stage 7 — Safety and compliance analogue: moisture, dockage and grade haircuts

**Gate:** `buyerDispositionForMoisture` and the grade table produce real haircuts/rejections; moisture shrink and dockage reduce settled bushels or price; a sample-grade or out-of-condition lot cannot pass as clean; gates persist on the settlement and are observable before delivery.

**Assessment: Functional on the elevator outlet; one outlet bypasses the moisture and lien gates (ELEV-H1).**

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Moisture disposition live | `elevator.ts#elevatorMoistureDisposition:384` → `buyerDispositionForMoisture:509`; `assertLotSaleable:446` uses the catalog severe gate | source-verified |
| Grade table real | `grade-discounts.ts#GRADE_DISCOUNTS`/`CANONICAL_GRADE_DISCOUNTS`; `market-sale-paths.ts#gradeDiscountFromPriceCents`; `_downgraded`/`sample` fall back to `DEFAULT_GRADE_DISCOUNT` (elevator.ts:313–324) | source-verified |
| Shrink/dockage in cash | `elevatorScaleShrink:248`, `elevatorDryingFeeCents:206`, `crackedGrainDockageCents:341`, `binMixingDockageCents:364`, `inspectionDefectReveal:772`, mycotoxin index in `settle_elevator` (`:1720–1726`) | source-verified |
| Sample/out-of-condition rejected or downgraded | `assertLotSaleable` → `ELEVATOR_REJECTED` with `manage_storage`/`dry_batch`; bin-mixing downgrade `binGradeAfterMixing:845`; inspection defect downgrade (`logistics.ts:1743–1753`); `sellSpotLot` forces the sample-grade quote (`markets.ts:1037`) | source-verified |
| Observed before delivery | `get_elevator_matrix` publishes `moisturePct`, `disposition`, `dryingCents`, `discountCents`, `acceptedTodayBu`, `deferredBu`; `get_observation().sales` publishes lot quality haircuts; `moistureSettlementPreview` in `settle_elevator` result (`:2135–2142`) | source-verified |
| Persisted on settlement | `settle_elevator` result echoes `grade`, shrink, drying, cracked/mixing/inspection dockage, `mycotoxinRisk`; ticket lines summed and reconciled to cash | source-verified |
| **Negotiated-outlet bypass** | `settle_negotiated_sale` calls `sellSpotLot` without `assertLotSaleable`/`lienSaleStatusForLot`; graded hold still enforced inside `sellSpotLot` | source-verified → **ELEV-H1** |

## Complete trace

- **Public tool/action + schema:** `settle_elevator`, `get_elevator_matrix`, `get_inventory`/`get_field_status` (quality observability), `manage_storage` (`dry_batch` enabling action), `sell_spot`, `settle_negotiated_sale`.
- **Registration / availability predicate:** grade/moisture reads available `*`; `settle_elevator`/`sell_spot` `M/A/E`; drying via `manage_storage` per storage group.
- **Handler:** `settle_elevator` resolves `handlingProfile` from `context.catalog.grainHandling`, computes gates, reveals inspection defect, resolves `effectiveGrade`, calls `settledLotPriceCents` (grade floor + reputation + delivery miss), applies certification/malting stages, posts dockage, builds and reconciles the ticket.
- **Engine mutation:** no quality state is rewritten at sale except lot consumption; the downgrade affects price only; drying previously paid via `dry_batch` is credited (`dryingFeeAlreadyPaidCents`).
- **Scheduler/Night caller:** none regrades at settlement; nightly stored-quality shrink (`advanceStoredCropQuality`) is a separate storage path.
- **Persisted state & invariants:** settlement record carries `netCents`; invariant hub checks ticket uniqueness and economic thresholds.
- **Observation/alert:** matrix preview, `get_elevator_slots`, moisture/drying alerts; `observe-alerts` names `get_elevator_slots` for full slots and `manage_storage` for wet lots.
- **Ledger/NAV settlement:** dockage debits `marketing`/credits `cash`; grade haircut is embedded in the per-unit price, so no second debit; `scoreFarmRun` reads the net cash.
- **Exact source symbols:** `buyerDispositionForMoisture`, `assertLotSaleable`, `GRADE_DISCOUNTS`, `gradeDiscountFromPriceCents`, `binGradeAfterMixing`, `inspectionDefectReveal`, `elevatorScaleShrink`, `settledLotPriceCents`, `sellSpotLot`.

## Verdict

Grading, moisture shrink, dockage and inspection are real and persist to cash on the elevator outlet. A wet or pledged lot can still be settled through the negotiated-sale outlet because that path omits `assertLotSaleable` and the lien guard — ELEV-H1 (High). Fix and regressions: [findings-and-fixes.md#elev-h1--high](findings-and-fixes.md#elev-h1--high).
