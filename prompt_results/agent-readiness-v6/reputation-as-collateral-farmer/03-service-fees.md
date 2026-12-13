# Stage 3 - Service fees

Standing reaches some professional fees (vet consultation, vet call, animal
care, input-supplier service) but not the nutritionist or agronomist
consultation fee even though both multipliers are published. REP-01 is
reproduced at its current owner.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Vet consult fee | `manage_consultation action=request specialistId=vet` | `consultationToolEntries` | `request` branch | `fee = round(25,000 x reputationServiceFeeMultiplier(vetScore))` | - | Invariant allows the vet fee within a 0.9-1.1 band of the catalog fee | Status publishes `vetStanding` | Posted fee debits `professional_fees` | `src/farmbench/engine/consultation.ts#requestConsultation:400-411` | source-verified |
| Vet call fee | `manage_livestock action=call_vet` | Livestock tools | call-vet handler | `reputationServiceFeeMultiplier(vet score)` | - | - | - | Posted fee | `src/farmbench/engine/livestock/call-vet.ts:48` | source-verified |
| Animal care fee | `husbandry_task` (vet care task) | `animalCareToolEntries` | Care handler | `reputationServiceFeeMultiplier(...)` at line 1643 | - | - | - | Posted fee | `src/farmbench/tools/registry/animal-care.ts:1643` | source-verified |
| Input supplier service | `order_input` | `marketInputToolEntries` | Order handler | `reputationServiceFeeMultiplier(supplierScore)` at input-market.ts:689 | - | - | - | Posted fee | `src/farmbench/engine/input-market.ts:689` | source-verified |
| Nutritionist consult fee | `manage_consultation action=request specialistId=nutritionist` | Same tool | Same | `feeMultiplier = 1` (only vet is special-cased) | - | Invariant requires the exact catalog fee for non-vet | Status publishes `nutritionistStanding` with a `price` multiplier | Posted at full 12,000c | `src/farmbench/engine/consultation.ts#requestConsultation:402-407`; `#nutritionistConsultStanding` | source-verified |
| Agronomist consult fee | `manage_consultation action=request specialistId=agronomist` | Same tool | Same | `feeMultiplier = 1` | - | Exact catalog fee required | Status publishes `cropConsultantStanding` with a `price` multiplier | Posted at full 15,000c | `src/farmbench/engine/consultation.ts#requestConsultation`; `#cropConsultantStanding` | source-verified |

## Walk decision

- Vet, nutritionist and contractor fees fall with standing through the
  documented multiplier: **only the vet does**. Nutritionist and agronomist
  standing is advertised but does not reduce cash.
- Fully functional: **no** (REP-01).
