# Stage 7 — Safety and compliance analogue: moisture, dockage and grade haircuts

## Scope
Verify the moisture gate and grade table produce real haircuts/rejections, shrink and dockage reduce settled value, a sample-grade or out-of-condition lot cannot pass as clean, and the gates persist and are observable before delivery.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Severe moisture rejection gate | `elevator.ts#elevatorMoistureDisposition`, `#assertLotSaleable` | source-verified |
| Dry disposition charges drying fee (catalog rate) | `elevator.ts#elevatorDryingFeeCents`; `settle_elevator` `wetLotSettlementAdjustment` | source-verified |
| Moisture shrink reduces paid bushels | `wetLotSettlementAdjustment` (catalog shrink % per point) | source-verified |
| Grade haircut from canonical table | `grade-discounts.ts#GRADE_DISCOUNTS`; `market-sale-paths.ts#gradeDiscountFromPriceCents` | source-verified |
| Unknown/`_downgraded` grade falls to 5% default | `grade-discounts.ts#DEFAULT_GRADE_DISCOUNT` | source-verified |
| Sample grade / mycotoxin suspect cannot be upgraded by caller price | `markets.ts#sellSpotLot` (`effectiveGradeForLot === 'sample'` forces authoritative quote) | source-verified |
| Inspection-defect reveal can only downgrade + dock | `elevator.ts#inspectionDefectReveal`, `settle_elevator` | source-verified |
| Bin-mixing dockage from provenance | `elevator.ts#binMixingDockageCents`, `binGradeAfterMixing` | source-verified |
| Pre-delivery observation of moisture/dockage | `logistics.ts#quote_elevator_inspection`, `get_elevator_matrix` `ticketLines`, `observe` `moistureSettlementPreview` | source-verified |

## Gate trace

- **Exposed:** `quote_elevator_inspection` (read-only), `get_elevator_matrix` (read), `settle_elevator` (write).
- **Reachable:** moisture comes from persisted lot state; handling profile from catalog.
- **Executed:** `assertLotSaleable` gates reject; else `wetLotSettlementAdjustment` computes shrink+drying; `effectiveGradeForLot`+`binGradeAfterMixing`+`reveal` produce the grade, priced with the canonical table.
- **Effective:** all of the above appear as explicit ticket lines (`moisture_shrink`, `drying_charge`, `grade_discount`, `cracked_grain_dockage`, `bin_mixing_dockage`, `mycotoxin_dockage`, `inspection_defect`, `queue_idle`) and reconcile to cash.
- **Observable:** pre-delivery inspection quote publishes `defectRate`/`expectedDockageCents`; matrix ticket preview shows lines; `settle_elevator` returns `dryingFeeCents`, `shrinkQuantityBu`, `gradeDiscountCents`, `extraDockageCents`, `grade`.
- **Settled/durable:** ticket records `appliedGrade`/`harvestGrade`; the grade haircut is part of the settled cash.
- **Repeatable:** second sale of a re-hauled lot re-derives from state.

## Verdict

**Functional.** Moisture, shrink, dockage, grade haircuts and seeded inspection defects are all real and consequential. Two caveats: `ELEV-H1` (negotiated sale bypasses the gates) and `ELEV-L3` (`buyerDispositionForMoisture` is an alias only).
