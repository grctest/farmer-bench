# Gate 4 — Propagating (sprayers and application)

Real paths reach crops, pollinators/animals, neighbors, stored lots, workers, water, shared equipment/crew and contractors.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Spray order binds sprayer, field, product and operator | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` |
| Registration/availability | Operator qualification gates who may spray | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` |
| Handler | Label gate checks crop/stage/rate/buffer/REI before release | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` |
| Engine mutation | Efficacy and drift settle onto field, crop and neighbor state | `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`, `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` |
| Scheduler/Night caller | Work-window gate blocks calm/wet/trafficable violations | `src/farmbench/engine/work-windows.ts#workWindowGate`, `#assessWorkWindow` |
| Persisted state | Resistance stamp carries to later passes and fields | `src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass`, `#crossFieldResistanceUplift` |
| Observation/alert | Pollinator notice state plus active flag propagate to neighbors | `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`, `#pollinatorNoticeActive` (committed-artifact) |
| Recovery action | Custom hire replaces failed sprayer inside window | `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`, `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable` |
| Buyer/disposal gate | Stored-lot efficacy reflects pesticide storage truth | `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor`, `#inventoryPesticide` (committed-artifact) |
| Ledger/NAV settlement | Violations, waste duty and spray costs post to ledger/NAV | `src/farmbench/engine/compliance.ts#recordViolation`, `src/farmbench/engine/waste-system.ts#chargeWasteDuty`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
