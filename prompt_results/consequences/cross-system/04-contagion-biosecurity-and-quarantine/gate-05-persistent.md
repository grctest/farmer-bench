# Gate 05 — Persistent

Gate 5 requires that episode, standstill, quarantine, withdrawal, residue, and hold survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Purchase/move livestock, record treatment, sell/processor delivery via livestock registries; residue-lab and food-safety tools | src/farmbench/tools/livestock/registry-livestock.ts; src/farmbench/tools/registry/food-safety-residue-lab.ts |
| Registration/availability predicate | Tool schemas registered; sale eligibility checked before settlement | src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate; src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd |
| Handler | Movement, husbandry, health, and sale-gate handlers route to engine mutations | src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd; src/farmbench/engine/livestock-health.ts#recordTreatment |
| Engine mutation | Stamp episode/disease/standstill/withdrawal; settle mortality once | src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState; src/farmbench/engine/livestock-tick-helpers.ts#settleMortality; src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE |
| Scheduler/Night caller | Night tick advances herds, mortality, withdrawal countdown, and dead-stock clock | src/farmbench/engine/livestock-tick.ts#advanceHerdForTick; src/farmbench/engine/livestock-husbandry.ts#deadStockDeadlineHours |
| Persisted state | Herd replacement creates new id; episode link across replacement is bounded — see findings | src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState |
| Observation/alert | Disease projection, standstill/withdrawal/residue/dead-stock notices with enabling tool | src/farmbench/engine/observe-alerts.ts#herdDecisionProjection; src/farmbench/engine/observe-alerts.ts#noticeEnablingTool; src/farmbench/engine/observe.ts#buildObservation |
| Recovery action | Paid treatment, diagnostic, isolation, cleanout, legal disposal, depopulation | src/farmbench/engine/livestock-health.ts#recordTreatment; src/farmbench/engine/care.ts#recordHerdDiagnostic; src/farmbench/engine/waste-system.ts#chargeWasteDuty |
| Buyer/disposal gate | One authoritative gate across auction/processor/direct/custom-slaughter plus food-safety hold | src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES; src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock; src/farmbench/engine/food-safety.ts#lotConsumptionBlock |
| Ledger/NAV settlement | Head/lot removal, fines, charges, cash/receivables, NAV post once | src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav; src/farmbench/engine/livestock-processing.ts#cullSettlementCents |

Verdict: Partially functional

Evidence class: source-verified

## Notes

Source-only: no runtime probe. Disease, movement, withdrawal, sale-gate, food-safety, mortality, and dead-stock seams are verified; equipment-vector and inspection-outcome seams are recorded as gaps.
