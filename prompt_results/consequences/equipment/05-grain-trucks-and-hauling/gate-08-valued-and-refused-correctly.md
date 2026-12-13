# Gate 8 — Valued and refused correctly

**Gate verdict: PASS for grain grade/moisture/quality and truck condition valuation; PARTIAL for contamination and pest truth at every outlet.**

## Valuation truth (source-verified)

| Outlet | Basis | Refusal / discount | Source |
|---|---|---|---|
| Elevator receipt | Received lot carries moisture, test weight, grade, storage quality, DON/fusarium, bruise, variety, cleanout, harvest report, wet holding | Pest gate refuses at haul completion | [[src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder]] |
| Grain sale | `settledLotPriceCents` with grade discounts and moisture shrink | grade haircut | [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]] |
| Storage | `effectiveGradeForLot`, `mycotoxinRiskIndex` | wet/moldy regrade | [[src/farmbench/engine/drying.ts]] |
| Truck sale | `machineSaleQuoteCents` → commission/transport | leased, lien, in-use refused | [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] |
| Auction | condition × hours × age × noise; reserve on gross | reserve fail | [[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]] |
| NAV | machine `resaleValueCents` with haircut; lot value | leased 0 | [[src/farmbench/engine/scoring.ts#computeNav]] |

## Gaps

- Chemical/feed residue on a dirty trailer bed cannot be refused because no bed can be registered (P5-02).
- A haul spill is never recorded, so it cannot reach a water/soil liability outlet (P5-01).
- The pest gate is the one contamination refusal that is live; it fires only at completion, after freight is paid (P5-03).

## Evidence

Source-verified. Buyer behavior: **not re-probed**.
