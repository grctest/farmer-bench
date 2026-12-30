# Stage 12 — Unsellable and failed output

**Outcome:** functional (source-verified), with a note that no soybean
feed/crush diversion or field residue test exists (only moisture, grade,
mycotoxin and contract gates apply).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| 18% severe-moisture gate refuses the lot with `ELEVATOR_REJECTED` and points to drying | source-verified | `engine/elevator.ts#assertLotSaleable`, `#elevatorMoistureDisposition`; `markets-tool-sell-spot.ts`; `market-channels.ts`; `markets-specialty.ts` | pass |
| Drying is the real recovery path (dry_batch) | source-verified | `tools/registry/storage.ts` `dry_batch`; `engine/drying.ts#planDryerBatch` | pass |
| Sample-grade / mycotoxin / sprout refusal caps grade, not free cash | source-verified | `engine/drying.ts#mycotoxinRiskIndex`, `#settlementGradeCapForLot`; `engine/crop-quality.ts#cropQualityRefusal` | pass |
| Contract fallback factor 0.8 for a programme-labeled soybean lot with no signed contract | source-verified | `engine/timing-curves.ts#ipBackedContractFactor`, `#CONTRACT_FALLBACK_FACTOR`, `#contractSettlementMode` | pass |
| IP/high-oleic failure falls back to commodity/haircut, not premium | source-verified | `engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#failedLotPriceCents`; `markets-specialty.ts` `IDENTITY_GATES_FAILED`; `contractFactor` in `crop-completion-harvest.ts` | pass |
| Caller cannot inject identity/premium claims or a price | source-verified | `markets-specialty.ts` `sample_lot` (derives identity from state), `ignoredArgs`; `settle_specialty_contract` | pass |
| No feed/crush/manure outlet for soybean | source-verified | `catalog/data/markets/markets.json` (`oil_crush` is sunflower only) | by design |
| Residue-test/traceability holds | source-verified | `engine/food-safety.ts#RESIDUE_TESTED_PRODUCTS` does not include grain/soybean | n/a for grain |
| Invariants prevent double-sale / negative stock / graded-lot duplication | source-verified | `engine/state/invariants.ts#assertStateInvariants`, `#assertStorageAssignments`, `#assertHistoryAndGradedLots` | pass |
| A rejected lot cannot become cash | source-verified | sale outlets return zero payable and unchanged state on refusal; `no_contract` only for strict crops (not soybean) | pass |

## End-to-end trace

- **Tools**: `sell_spot`, `settle_elevator`, `sell_direct`, `sell_product`,
  `settle_specialty_contract`, `manage_storage` (`dry_batch`),
  `sample_lot`, `record_isolation`, `get_specialty_terms`.
- **Refusal path**: `assertLotSaleable`/severe gate returns `ELEVATOR_REJECTED`
  with `enablingTool: manage_storage`, `action: dry_batch`,
  `targetMoisturePct` (13 for soybean). State is returned unchanged.
- **Identity failure path**: `settle_specialty_contract` returns
  `IDENTITY_GATES_FAILED` with the failed gate list and no cash; a signed
  contract's lot is priced at the 0.8 fallback if no buyer.
- **Mutation**: only successful sales decrement inventory and post cash;
  rejected sales leave state untouched.
- **Invariants**: inventory quantity non-negative, unique lot ids, balanced
  ledger, history cap, wet-holding consistency, graded-lot checks.

## Notes

- No soybean feed/crush or manure diversion path exists; sample-grade soybean
  still sells at the spot grade haircut (0.15), which is the defined fallback.
- So `residue-test/traceability holds` do not apply to a raw grain lot; the
  grain-level gates are moisture, grade, mycotoxin and contract identity.
- A specialty programme's identity gates cannot be satisfied by caller labels
  because `sample_lot` derives the identity record from persisted seed/field
  state and `settle_specialty_contract` only reads that record.

