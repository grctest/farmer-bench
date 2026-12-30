# Stage 12 — Unsellable and failed output

## Scope checked

16% severe moisture gate; sample grade on mould/mycotoxin or sprout; food-grade contract
quality failure; elevator rejection; spot feed-grade haircut; contract fallback factor
0.8; drying/reconditioning; diversion/feed; hard stop with no cash mint;
`contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `mycotoxinRiskIndex`,
`grainGradeAfterStorageDays`, residue/traceability holds; `assertStateInvariants`;
nurse-crop no phantom inventory.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| Severe moisture rejection | every sale outlet | markets / storage | `assertLotSaleable` returns `ELEVATOR_REJECTED` with `manage_storage dry_batch` | — | refusal + enabling tool | `engine/elevator.ts#assertLotSaleable` | source-verified | Pass |
| Quality refusal (zero pay) | settlement | — | `cropQualityRefusal` (dry_bean/barley special; sample cap for others) + `refusedSaleDisposal` | lot `refusalReason` | zero-value disposal | `crop-quality.ts#cropQualityRefusal`, `market-sale-paths.ts#refusedSaleDisposal` | source-verified | Pass |
| Sample grade on mould | settlement | — | `effectiveGradeForLot`, `settlementGradeCapForLot` with `mycotoxinRiskIndex` | lot grade | quote | `drying.ts#effectiveGradeForLot`, `crop-quality.ts#settlementGradeCapForLot` | source-verified | Pass |
| Feed-grade haircut | settlement | — | `GRADE_DISCOUNTS feed: 0.12`; lower grade earns less | lot grade | settlement | `engine/grade-discounts.ts` | source-verified | Pass |
| Contract fallback | harvest/settlement | — | `contractSettlementMode` → 0.8× when unsigned; oats in `CONTRACT_DISCOUNTED_CROPS` | lot settlement mode | notice | `timing-curves.ts#contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR` | source-verified | Pass |
| Residue/traceability hold | sale | — | label/REI/PHI checks; `lienSaleGuard`; `gradedLotSaleGate` | lot state | refusal | `application-constraints.ts`, `lender.ts#lienSaleGuard` | source-verified | Pass |
| Invariants | dispatcher / tick / persistence | — | `assertStateInvariants` rejects non-reconciling lot/ledger state | — | throws | `engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Nurse crop phantom guard | intercropping | `plant_intercrop` | a companion creates `field.intercrop`/forage, never a grain lot | `field.intercrop` | inventory (no grain) | `engine/intercropping.ts#plantIntercrop` | source-verified | Pass |
| Rejected lot can't become cash | all outlets | — | `settledLotPriceCents` returns zero-payable refusal + disposal; caller price ignored | — | ledger | `market-sale-paths.ts#settledLotPriceCents` | source-verified | Pass |

## End-to-end trace

1. **Exposed** — every sale outlet shares `assertLotSaleable` and `settledLotPriceCents`.
2. **Reachable** — a wet (>16%) oats lot is refused at spot/direct/food hub with a
   drying enabling tool; a mouldy lot grades `sample`.
3. **Executed** — a refused lot leaves state untouched (rejection is non-destructive) and
   can be dried or disposed; a failed contract falls back to the 0.8× spot factor, not
   a cash mint.
4. **Effective** — grade/quality truth comes from persisted lot state; no rejected lot
   becomes cash; no graded lot can be sold twice (lot consumption + `incomePostedStamp`).
5. **Observable** — refusal codes, `enablingTool`, `disposal` and `assertStateInvariants`
   errors are specific.
6. **Settled/durable** — zero-pay disposal posts the documented disposal cost only.
7. **Repeatable** — a second season's bad lot hits the same guards.

## Assessment

Source-verified pass; the fallback chain (dry → feed haircut → 0.8× → sample → disposal)
is present. **Open defect from stage 10 remains:** the food-grade contract does not
quality-gate moisture/test weight (F-02), so a "failed spec" lot can still earn the
premium. No phantom inventory from the nurse crop.
