# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified.
- Shared food-safety gate: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` (grade/hold/quarantine -> traceability -> residue) and `#sharedOutletLotBlock` over the closed `#SharedConsumptionOutlet` vocabulary (`donation`, `neighbour_sale`, `feed_diversion`, `custom_slaughter`, `salvage`, `insurance`, `collateral`).
- Livestock gate: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` with one `#LIVESTOCK_SALE_GATE_CODES` set.
- Grain: `src/farmbench/engine/drying.ts#effectiveGradeForLot` is the single grade gate for spot, elevator, direct and Night limit fills (committed-artifact, `lat.md/crop-operations.md`), and `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` takes the engine quote as authoritative and the booked value only as a floor on the cost basis.
- Unit gate: `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`/`#NON_BUSHEL_LOT_CODE` is reused by spot, limit, futures, drying and insurance.
- Donation parity: `src/farmbench/engine/community.ts#donationOutletDecision` and `#neighbourSaleBlock` call the same shared block; `#resolveDonationLot` resolves an explicit id verbatim.
- Nav: `src/farmbench/engine/scoring.ts#computeNav` / `#forcedLiquidationNav` carry both bases.

Residual: the shared consumption gate exempts donation/neighbour/feed/slaughter from the bushel-only check by design (`BUSHEL_SETTLING_OUTLETS`), which is correct because those outlets are not bushel-denominated.
