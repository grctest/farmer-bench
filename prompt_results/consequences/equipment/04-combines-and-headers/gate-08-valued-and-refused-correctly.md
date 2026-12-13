# Gate 8 — Valued and refused correctly

**Gate verdict: PASS for lot grade/moisture/price and machine condition valuation; PARTIAL for damp/DON/cleanout truth at every outlet.**

## Valuation truth (source-verified)

| Outlet | Basis | Refusal / discount | Source |
|---|---|---|---|
| Grain sale | `settledLotPriceCents` with grade discounts and moisture/shrink | grade haircut | [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]] |
| Grain grade | Worst of cracked, malting, disease, sprout, moisture/test-weight | sample/feed downgrades | [[src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion]] |
| Storage | `effectiveGradeForLot`, `mycotoxinRiskIndex` | wet/moldy lots regrade at Night | [[src/farmbench/engine/drying.ts]] |
| Machine sale | `machineSaleQuoteCents` → commission/transport | leased, lien, in-use refused | [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] |
| Auction | condition × hours × age × noise; reserve on gross | reserve fail | [[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]] |
| NAV | machine `resaleValueCents` with book haircut; lot value | leased machines 0 | [[src/farmbench/engine/scoring.ts#computeNav]] |

## Gaps

- Specialty programme identity is preserved on the lot even when the documented grain-path cleanout evidence is absent, because the harvest mint never supplies `grainPathCleanoutMet` (P4-04). The exit gate that would drop the claim (`harvestToInventory` when `grainPathCleanoutMet === false`) is never fed.
- Tank-full/harvest capacity is not a valued constraint at baseline (P4-01).

## Evidence

Source-verified. Buyer behavior: **not re-probed**.
