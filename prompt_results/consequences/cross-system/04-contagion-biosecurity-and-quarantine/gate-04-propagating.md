# Gate 04 — Propagating

Spread reaches cohorts, premises, lots, processors, neighbours and buyers through persisted ids.

## Trace tuple

- **Public tool/action and schema**: movement, feed, contact, sale.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: movement/feeding handlers.
- **Engine mutation**: destination herd/lot state.
- **Scheduler/Night caller**: `livestock`, `markets`.
- **Persisted carrier → live reader**: `HealthEpisodeState.herdId` → [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]]; `InventoryLotState.sourceHerdId`/`origin` → [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]]; `HerdState.movements` → [[src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles]]; `materialLotId` → sale-gate episode check.
- **Observation/alert**: quarantine/standstill notice.
- **Recovery action**: isolate/clear.
- **Buyer/disposal gate**: `livestockSaleGate`, `lotConsumptionBlock`.
- **Ledger/NAV settlement**: evasion fine, treatment cost.
- **Exact source symbols**: [[src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd]], [[src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd]].
- **Evidence class**: source-verified.

## Assessment

Cross-herd spread is carried by movements, premises ids and material-lot ids, and each has a reader in the sale gate or food-safety gate. Pen-level rows are reasoned at herd detail; per-pen isolation is documented in `livestock-cohorts.ts` (one infected pen must not degrade a clean pen). One partial hop: zone distance (F1).

**Result: PARTIAL — F1.**
