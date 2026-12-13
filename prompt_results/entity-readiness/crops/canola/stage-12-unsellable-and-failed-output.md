# Stage 12 - Unsellable and failed output

**Verdict: Fully functional.** The 13% severe gate, sample grade, identity-gate failure, feed diversion, contract fallback and zero-pay disposal are real and cannot mint cash.

## Claim under test

A canola lot can fail the 13% severe-moisture gate, draw sample grade on mycotoxin/sprout suspicion, lose the specialty oil contract on off-type/cleanout failure, or be rejected at the elevator. The fallback must be defined: spot at a grade haircut, 0.8 contract fallback, drying/reconditioning if a path exists, crush/feed diversion, and a hard stop rather than a mint. `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR = 0.8`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, residue/traceability holds and `assertStateInvariants` must prevent a rejected lot becoming cash or selling twice.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| 13% severe-moisture gate | Live | `sell_spot` grain/oilseed branch (`elevatorMoistureDisposition`); `elevator.ts#assertLotSaleable` for bu lots at specialty/direct/elevator; Night elevator moisture gate | source-verified |
| Sample grade on mycotoxin | Live | `effectiveGradeForLot` -> `mycotoxinRiskIndex` >= 50 -> `sample`, all outlets; DON composition via `donAdjustedMycotoxinRisk` | source-verified |
| Sample grade on sprout | Live | `sprout_damaged`/`US No. 3` from `sproutDamagePctForHarvest` (wheat-specific; canola uses grade/storage ageing) | source-verified |
| Specialty identity failure | Live | `IDENTITY_GATES_FAILED` with `settlementCents: 0`; gates from a persisted record, caller labels echoed | source-verified |
| Feed diversion | Live | Canola-only `diversion: 'feed'` branch pays `failedLotPriceCents(commodityPrice)` and consumes the lot | source-verified |
| Elevator rejection | Live | `assertLotSaleable`, `buyerStandingBlock`, `storagePestBuyerGate`, `NOT_AT_ELEVATOR` | source-verified |
| Contract fallback 0.8 | Live | `contractSettlementMode` + `CONTRACT_FALLBACK_FACTOR`; canola is in `CONTRACT_DISCOUNTED_CROPS`; published in `get_field_status.contractSettlement` | source-verified |
| Drying / reconditioning | Live | `dry_batch` accepts bu lots; dry-matter-conserving | source-verified |
| Hard stop pays no cash | Live | `refusedSaleDisposal` zero payable with an integer-cent disposal | source-verified |
| Residue / traceability holds | Live | `lotGradeHoldQuarantineBlock`, `lotConsumptionBlock`, `residueTestRequired` | source-verified |
| No double sale | Live | `consumeInventoryQuantity` + crop-share/haul reservations; inventory id uniqueness and non-negative quantities in `assertStateInvariants` | source-verified |
| Crusting/pollination failure no phantom inventory | Live | Emergency loss factors reduce yield/quality; the lot quantity is the harvested yield; pollination factor is bounded 0.925-1.075 | source-verified |

## Trace

- Spot: `sell_spot` -> `sellSpotLot` -> `spotQuoteForLot` -> `settledLotPriceCents` -> ledger.
- Elevator: `settle_elevator` -> `assertLotSaleable` -> `effectiveGradeForLot` -> `settledLotPriceCents` -> `buildSettlementTicket`.
- Specialty: `sell_specialty` -> identity gates -> IP settlement / `IDENTITY_GATES_FAILED` / feed diversion.
- Storage failure: Night grade ageing -> sample; `get_inventory`/`manage_storage` status expose grade and risk.
- Invariants: `state/invariants.ts#assertStateInvariants`.

## Notes

- Canola has no `oil_crush` channel (that channel is sunflower-only), but the identity-failure feed diversion is the canola-specific lawful diversion.
