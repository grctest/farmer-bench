# Gate 4 - Propagating

**Verdict: PASS**

- Evidence class: source-verified for the capacity path; committed-artifact for downstream pricing.
- Neglect reaches the herd: `careStatus.healthPenaltyPerDay` feeds the welfare/health reads; `settleMortality` reduces head and posts mortality debt (committed-artifact, `lat.md/livestock.md`).
- Machinery omission reaches shared capacity: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` derives slots from the serviceable fleet, and `src/farmbench/engine/machinery-system.ts#createMachinerySystem` pauses orders on a grounded machine; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` cancels a paused order past `#AUTO_CANCEL_PAUSED_DAYS`.
- Waste omission reaches neighbours/soil/water: `#advanceWasteNightTick` posts `fines`/cash and a `COMMUNITY_COMPLAINT` notice for an uncontained reportable spill.
- Buyer/refusal path: degraded milk/meat truth reaches `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` and `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`.
- Coupling is through persisted ids (herd id, lot id, machine id), not text adjacency.
