# Gate 04 — Propagating

The cause reaches another entity only through a real persisted coupling field and a live reader.

## Trace tuple

- **Public tool/action and schema**: `move_herd`, `rotate_pasture`, feed/contaminated-material use, sale and processing.
- **Registration / availability**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler / engine mutation**: movement and episode writers in [[src/farmbench/engine/livestock-movements.ts]], lot origin writes at harvest/processing.
- **Scheduler/Night caller**: `livestock` slot; material-vector episode stamper (`MATVEC-<lot>-<year>-<day>`).
- **Persisted coupling fields**: `HealthEpisodeState.herdId` and `materialLotId` ([[src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState]]), `InventoryLotState.sourceHerdId` and `origin.herdId` ([[src/farmbench/engine/state/storage-state.ts#InventoryLotState]]), `HerdState.movements` ([[src/farmbench/engine/state/herd-state.ts#HerdState]]).
- **Live readers**: [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]] resolves `sourceHerdId`/`origin.herdId` for traceability; [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]] reads episodes and movements; [[src/farmbench/engine/observe-alerts.ts#herdDecisionProjection]] projects the decision.
- **Observation/alert**: quarantine/standstill notices with `enablingTool`.
- **Recovery action**: clearance, treatment, chain audit.
- **Buyer/disposal gate**: `livestockSaleGate` `QUARANTINE_BLOCK`/`STANDSTILL_BLOCK`; `lotConsumptionBlock` `TRACEABILITY_INCOMPLETE`.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]] quarantine markdown; evasion fine via [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Evidence class**: source-verified.

## Assessment

Spread is carried by persisted ids, not by notices. The material-vector episode id is the shared idempotency root between the Night stamper and the sale gate (`livestock-movements.ts:521-525`, `:610-694`). One partial gap remains in the sale-gate distance authority (F1): for a non-avian herd with an active HPAI zone and an unresolved premises distance, the zone block is skipped (`livestock-sale-gate.ts:641-655` restricts the fallback to avian flocks), and a caller-supplied `distanceToInfectedPremisesMiles` outranks the persisted premises distance (`:610`).

**Result: PARTIAL — F1.**
