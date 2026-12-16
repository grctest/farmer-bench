# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified.
- Shared gate: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` and `#sharedOutletLotBlock` over `#SharedConsumptionOutlet` (donation, neighbour_sale, feed_diversion, custom_slaughter, salvage, insurance, collateral).
- Grain pricing: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`; grade table `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` with `#DEFAULT_GRADE_DISCOUNT` for unknown/`_downgraded` labels.
- Elevator: `src/farmbench/engine/elevator.ts#buildSettlementTicket`/`#persistElevatorSettlement`/`#elevatorSettlementTicketId`.
- Unit routing: `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`/`#NON_BUSHEL_LOT_CODE` (bunch/root/weight lots cannot be read as bushels).
- Specialty downgrade: `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade`, `#failedLotPriceCents`, `#clampSpecialtyDiscountCents`.
- Fish lien: `src/farmbench/engine/lender.ts#fishLienSaleGuard`.
- Honey: `#apiarySaleBlocked` re-checks at sale, so early bottling cannot escape a later treatment hold.
