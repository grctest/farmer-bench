# Gate 8 — Valued and refused correctly

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]]`, `[[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]]`; crop lot pricing via `[[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]]` |
| Persisted state | planter condition/hours/age; crop lot grade/quantity |
| Evidence class | source-verified (machine valuation) / unverified (crop refusal) |

Assessment: planter resale consumes condition/hours/age. Whether a thin/failed
stand or contaminated crop lot is refused or discounted at every outlet was not
verified in this pass.

Seed lot refusal: trait-unlicensed seed is gated at planting
(`seedLotPlantingEligibility`), which is a real refusal path.
