# Gate 02 — Immediate and stateful

The event stamps a persisted health episode, disease, quarantine or hold on real entities.

## Trace tuple

- **Public tool/action and schema**: purchase/movement, contaminated-material feed, treatment.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler → engine mutation**: movement/tick writers.
- **Scheduler/Night caller**: `livestock` slot.
- **Persisted state**: `HerdState.disease` (`pathogen`, `daysRemaining`, `quarantined`, `controlZoneMiles`, `standstillRadiusMiles`), `quarantineUntilDay`, `HealthEpisodeState` (`startedYearIndex`, `herdId`, `materialLotId`), `HerdState.treatments`, `InventoryLotState.residueTestResult`/`lotHoldUntilTick`.
- **Observation/alert**: derived from those fields.
- **Recovery action**: treat/clear.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]].
- **Ledger/NAV settlement**: fine/treatment postings.
- **Exact source symbols**: [[src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode]], [[src/farmbench/engine/livestock-health.ts#recordTreatment]].
- **Evidence class**: source-verified.

## Assessment

Each event writes a persisted field on the herd or lot before any notice is generated. The material-vector episode id is the idempotency root shared by the Night stamper and the sale gate (`livestock-movements.ts:514-525,643-650`). No gate-2 finding.

**Result: PASS.**
