# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified for the gates; committed-artifact for milk pricing.
- Animal outlets: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` is the single gate; `#LIVESTOCK_SALE_GATE_CODES` covers standstill, control zone, quarantine, withdrawal, traceability, deadstock, certificate and immature batch. `#livestockSaleEnablingTool` maps each code to a clearing tool.
- Milk: `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` derives grade/hold/temperature once for processor and alternate outlets (committed-artifact, `lat.md/compliance-trade.md`), with `#tankDumpNotice` and `#missedMilkingFactor`.
- Crop lots: `src/farmbench/engine/drying.ts#effectiveGradeForLot` + `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- Donation/neighbour sale: `src/farmbench/engine/community.ts#neighbourSaleBlock` reuses `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`.
- Machine value: `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` reads persisted condition; `src/farmbench/engine/lender.ts#lienSaleGuard` blocks pledged assets.

No outlet was found that consumes a caller-supplied grade instead of persisted truth.
