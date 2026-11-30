# Gate 08 — Valued and refused correctly

Gate 8 requires that every sale, processing, donation, and collateral outlet consumes one sale-gate and food-safety truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Purchase/move livestock, record treatment, sell/processor delivery via livestock registries; residue-lab and food-safety tools | src/farmbench/tools/livestock/registry-livestock.ts; src/farmbench/tools/registry/food-safety-residue-lab.ts |
| Registration/availability predicate | Tool schemas registered; sale eligibility checked before settlement | src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate; src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd |
| Handler | Movement, husbandry, health, and sale-gate handlers route to engine mutations | src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd; src/farmbench/engine/livestock-health.ts#recordTreatment |
| Engine mutation | Stamp episode/disease/standstill/withdrawal; settle mortality once | src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState; src/farmbench/engine/livestock-tick-helpers.ts#settleMortality; src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE |
| Scheduler/Night caller | Night tick advances herds, mortality, withdrawal countdown, and dead-stock clock | src/farmbench/engine/livestock-tick.ts#advanceHerdForTick; src/farmbench/engine/livestock-husbandry.ts#deadStockDeadlineHours |
| Persisted state | Episode, HerdState disease/treatments/quarantine/movements, lot holds persist | src/farmbench/engine/state/herd-state.ts#HerdState; src/farmbench/engine/state/herd-care-state.ts |
| Observation/alert | Disease projection, standstill/withdrawal/residue/dead-stock notices with enabling tool | src/farmbench/engine/observe-alerts.ts#herdDecisionProjection; src/farmbench/engine/observe-alerts.ts#noticeEnablingTool; src/farmbench/engine/observe.ts#buildObservation |
| Recovery action | Paid treatment, diagnostic, isolation, cleanout, legal disposal, depopulation | src/farmbench/engine/livestock-health.ts#recordTreatment; src/farmbench/engine/care.ts#recordHerdDiagnostic; src/farmbench/engine/waste-system.ts#chargeWasteDuty |
| Buyer/disposal gate | Main outlets refuse; equipment-laundered path unproven — gap recorded | src/farmbench/engine/food-safety.ts#apiarySaleBlocked |
| Ledger/NAV settlement | Head/lot removal, fines, charges, cash/receivables, NAV post once | src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav; src/farmbench/engine/livestock-processing.ts#cullSettlementCents |

Verdict: Partially functional

Evidence class: source-verified

## Notes

Source-only: no runtime probe. Disease, movement, withdrawal, sale-gate, food-safety, mortality, and dead-stock seams are verified; equipment-vector and inspection-outcome seams are recorded as gaps.
