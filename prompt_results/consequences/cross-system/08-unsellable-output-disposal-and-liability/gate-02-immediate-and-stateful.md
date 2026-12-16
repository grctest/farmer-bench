# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- Persisted unsound stamps and holds: `src/farmbench/engine/state/storage-state.ts#InventoryLotState` (`grade`, `lotHoldUntilTick`, residue result, contamination), `src/farmbench/engine/state/herd-state.ts#HerdState` (`disease`, `treatments`, dead individual rows), `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, waste seam (`src/farmbench/engine/state/types.ts` waste spills/collection), insurance policy seam (`src/farmbench/engine/state/advanced-systems-state.ts`, validated by `src/farmbench/engine/state/invariants-insurance.ts#assertInsuranceState`).
- Sale/disposal gates read that state: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`.
- The first effect is a state mutation, not a notice.
