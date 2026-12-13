# Stage 12 - Unsellable and failed output

**Verdict: Fully functional.** The 22% severe refusal, sample grade, splits/FM caps, identity-gate failure, 0.8 fallback and zero-pay disposal are real and cannot mint cash. Re-drying is unavailable (DRY-01), which is a storage finding rather than a failure of this gate.

## Claim under test

A dry-bean lot can fail the severe-moisture gate near 22%, draw sample grade, be docked for splits or foreign material, or be rejected at the elevator. The fallback must be defined: spot at a grade haircut, 0.8 contract fallback, re-drying if a path exists, feed diversion, and a hard stop rather than a mint. `contractSettlementMode`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, residue/traceability holds and `assertStateInvariants` must prevent a rejected lot becoming cash or selling twice.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| 22% severe refusal | Live | `crop-quality.ts#cropQualityRefusal` dry_bean branch (moisture > 22 -> sample, zero payable); reached by every outlet through `settledLotPriceCents`; `settledLotPriceCents` also defaults `severeMoisturePct` to 22 for dry_bean | source-verified |
| Sample grade on mycotoxin | Live | `effectiveGradeForLot` -> `mycotoxinRiskIndex` >= 50 -> `sample` | source-verified |
| Splits / FM dock and refusal | Live | `dryBeanDockCentsPerLb`; refusal shares in `cropQualityRefusal` | source-verified |
| Identity-gate failure (food-grade programme) | Live | `IDENTITY_GATES_FAILED` with zero settlement; gates from persisted record; caller labels echoed | source-verified |
| Elevator rejection | Live | `assertLotSaleable` (only for bu lots - dry bean is lb, so the lot-level severe gate is the `cropQualityRefusal` one), `buyerStandingBlock`, `storagePestBuyerGate`, `NOT_AT_ELEVATOR` | source-verified |
| Contract fallback 0.8 | Live | `contractSettlementMode` + `CONTRACT_FALLBACK_FACTOR`; dry_bean is non-strict so `spot_fallback` is authorised and matches the sale path | source-verified |
| Re-drying | **Unavailable** | DRY-01 | source-verified |
| Hard stop pays no cash | Live | `refusedSaleDisposal` zero payable with an integer-cent disposal | source-verified |
| Residue / traceability holds | Live | `lotGradeHoldQuarantineBlock`, `lotConsumptionBlock`, `residueTestRequired` | source-verified |
| No double sale | Live | `consumeInventoryQuantity` + reservations; inventory id uniqueness and non-negative quantities in `assertStateInvariants` | source-verified |
| Failure without phantom inventory | Live | Losses reduce yield/quality; the lot quantity is the harvested yield; no phantom lot is minted | source-verified |

## Trace

- Spot/direct: `sell_spot`/`sell_direct` -> `settledLotPriceCents` (refusal matrix) -> ledger.
- Elevator: `settle_elevator` -> `buildSettlementTicket`.
- Specialty: identity gates -> settlement or refusal.
- Storage failure: Night grade ageing -> sample.
- Invariants: `state/invariants.ts#assertStateInvariants`.
