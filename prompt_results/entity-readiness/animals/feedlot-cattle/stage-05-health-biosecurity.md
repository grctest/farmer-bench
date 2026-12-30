# Stage 05 — Health and biosecurity (best and worst)

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | `manage_livestock action=treat` provider-visible and recorded on the herd | source-verified | `registry-livestock-husbandry.ts#treatLivestock`; `HUSBANDRY_ACTION_HANDLERS` | Pass |
| Executed | `recordTreatment` persists a bounded `TreatmentRecord` (id, groupId, product, ticks, withdrawal) | source-verified | `engine/livestock-health.ts#recordTreatment` | Pass |
| Executed | `withdrawalTicksRemaining` = max(0, start + withdrawal − currentTick) | source-verified | `livestock-health.ts#withdrawalTicksRemaining` | Pass |
| Executed | Withdrawal blocks every sale outlet via `saleGateForHerd`/`livestockSaleGate` (`WITHDRAWAL_BLOCKED` / `WITHDRAWAL_ACTIVE`) | source-verified | `livestock-cohorts.ts#saleGateForHerd`; `livestock-sale-gate.ts#livestockSaleGate` | Pass |
| Executed | `advanceHerdDisease` seeds quarantine + prevalence and decays over 14 days | source-verified | `livestock-disease.ts#advanceHerdDisease`; `livestock-tick.ts` night call | Pass |
| Executed | `herdWelfare` reflects condition, health, space, facilities and care | source-verified | `livestock-welfare.ts#herdWelfare` | Pass |
| Executed | `callVetLivestock` reachable via `manage_livestock action=call_vet`; requires live `issue_vet_script`; debits `veterinary`/cash once; clears disease and lifts health | source-verified | `engine/livestock/call-vet.ts#callVetLivestock`; `registry-livestock-husbandry.ts:1628` | Pass |
| Executed | `manage_livestock` schema description omits `call_vet` | source-verified | `tools/livestock/livestock.ts:131` | **Fail — FL-06** |
| Effective | Clinical sickness flag (`clinicalSick`) blocks carcass delivery when severity/condition/health/prevalence crosses thresholds | source-verified | `livestock-health.ts#deriveClinicalSick`; `processorDeliveryAcceptance` | Pass |
| Effective | Processor welfare floor 50 rejects a poor-welfare pen | source-verified | `livestock-processing.ts#DELIVERY_WELFARE_FLOOR`; `processorDeliveryAcceptance` | Pass |
| Observable | Observation publishes withdrawal clocks with cause and remaining days | source-verified | `observe-views.ts#herdWithdrawalClocks`; `observe.ts#HerdObservation.withdrawal` | Pass |
| Observable | Veterinarian fee + disease clearance visible in the call result and ledger | source-verified | `call-vet.ts#callVetLivestock` | Pass |
| Settled | Vet fee posted once to ledger; cash recalculated from ledger; reputation moves | source-verified | `call-vet.ts` `postLedgerEntry` + `adjustReputation` | Pass |

## Trace

1. Agent calls `manage_livestock action=treat` with a product and dose. Handler
   `treatLivestock` runs `assessTreatmentPrecision` (species, dose, route,
   vet-script), computes label withdrawal, rejects `WITHDRAWAL_TOO_SHORT`,
   then writes `herd.treatments` via `recordTreatment`.
2. `livestockSaleGate` → `saleGateForHerd(herd, herd.treatments, currentTick,
   animalIds)` computes the longest outstanding withdrawal. Any sale path
   (`sell_livestock`, `send_to_processing`, `manage_livestock action=processor_delivery`,
   `sell_product`) is refused before head/cash moves.
3. `advanceHerdForTick` (Night) runs `advanceHerdDisease` (bounded annualized
   hazard, quarantine, prevalence), `diseasePenalties`, `deriveClinicalSick`,
   and `settleMortality`. The persisted disease/health state feeds `herdWelfare`
   and `beefCarcassGrade`.
4. `call_vet`: requires an existing `issue_vet_script` (`VET_SCRIPT_REQUIRED`
   otherwise); refuses reportable pathogens (`REPORTABLE_DISEASE_HOLD`); charges
   `FEE_CENTS * vet reputation multiplier`; clears disease and raises health.

## Gaps

- **FL-06 (Low)** — the `manage_livestock` description does not advertise
  `call_vet` (nor `processor_delivery`), even though both are live.
- No feed-safety hold finding for feedlot; the generic `lotFoodSafetyBlock`
  applies (quarantine / assay hold) before sale.

## Verdict

**Fully functional** for treatment, withdrawal, disease, welfare, vet fees and
the health sale hold (source-verified). Description drift is Low (FL-06).
