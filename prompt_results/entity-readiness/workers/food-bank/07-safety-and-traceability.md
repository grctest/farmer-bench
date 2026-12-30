# 07 — Safety, food-safety and traceability

**Scope.** Food-safety and traceability gates on the donation outlet,
observability before the call, specific non-destructive refusals and recovery.

**Stage verdict: Partially functional** (source-verified; FB-H1, FB-H2).

## Gate order (product branch)

1. `lotGradeHoldQuarantineBlock` (`food-safety.ts`):
   - egg contamination share > threshold → `UNSOUND_LOT` (`dispose_contaminated_eggs`)
   - `lotHoldActive` (lotHoldUntilTick) → `RESIDUE_HOLD_ACTIVE` (`get_food_safety_status`)
   - `lot.quarantined` → `UNSOUND_LOT` (`sample_lot`)
   - `UNSOUND_LOT_GRADES` (unsound/spoiled/rotten/rotted/unsafe/rejected/condemned/contaminated/cull) → `UNSOUND_LOT` (`sample_lot`)
   - persisted `refusalReason` → `UNSOUND_LOT` (`sample_lot`) — no current writer (FB-H2)
2. `traceabilityComplete` → `TRACEABILITY_INCOMPLETE` (`record_chain_audit`)
3. `residueTestRequired` → persisted `residueTestResult` or seeded `residueTestOutcome` → fail = `RESIDUE_HOLD_ACTIVE` (`get_food_safety_status`)
4. `neighbourSaleBlock` → honey withdrawal (`HONEY_WITHDRAWAL_ACTIVE`), finished-good withdrawal/expiry (`WITHDRAWAL_ACTIVE`/`EXPIRED_PRODUCT`), graded-lot hold
5. `lotSettlementGuard({ foodSafety: false })` → byproduct (`NOT_SELLABLE`, e.g. seed/digestate), lien (`SALE_REQUIRES_LIEN_RELEASE`)
6. `quantity > remainingUnits` → `INTAKE_CAPACITY_EXCEEDED`

## Trace

- Public tool: `donate` (order 87, `M/A/E`).
- Handlers/engine: `lotConsumptionBlock`, `sharedOutletLotBlock`,
  `neighbourSaleBlock`, `lotSettlementGuard`, `gradedLotSaleGate`,
  `finishedGoodSaleGate`, `lotFoodSafetyBlock`, `byproductSaleGate`,
  `lienSaleGuard`.
- Observation: `get_food_safety_status` (lot holds/withdrawals),
  `get_inventory` (lot fields incl. `grade`, `origin`, `lotHoldUntilTick`),
  `get_community` (standing, donation history), `buildObservation` alerts.
- Invariants: `assertCommunity`, `assertReputation`, `assertFoodBankIntake`.

## Evidence matrix

| Claim | Class |
|---|---|
| Held, quarantined, unsound, untraceable, residue-failed and lien-held lots are refused | source-verified |
| Refusals are non-destructive (state unchanged) with an enabling tool | source-verified |
| `RESIDUE_HOLD_ACTIVE` is unregistered at the dispatcher boundary | source-verified (FB-H1) |
| Quality refusal (`cropQualityRefusal`) is not re-run at donation | source-verified (FB-H2) |
| Fruit/flower refused lots dispose with `OK` | source-verified (FB-L2) |
| Runtime refusal codes | not re-probed |

## Findings

FB-H1 (result-code classification), FB-H2 (crop-quality refusal), FB-L2
(disposal code).
