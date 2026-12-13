# Gate 01 — Triggerable and reachable

Infection, movement or exposure can occur through public tools or Night paths; a prose outbreak is not enough.

## Trace tuple

- **Public tool/action and schema**: `buy_livestock`, `move_herd`, `sell_livestock`, `husbandry_task`, `issue_vet_script`, `collect_waste`, feed/material use.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]], [[src/farmbench/tools/registry.ts#availableToolsForState]].
- **Handler**: livestock/animal-care registry handlers.
- **Engine mutation**: herd disease/quarantine, material-vector episode, treatment record, deadstock.
- **Scheduler/Night caller**: `livestock` slot in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]].
- **Persisted state**: `HerdState.disease`, `HealthEpisodeState`, `HerdState.treatments`, `InventoryLotState.residueTestResult`.
- **Observation/alert**: disease/withdrawal notices.
- **Recovery action**: treat, isolate, dispose.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]], [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbol**: [[src/farmbench/engine/tick.ts#runTick]].
- **Evidence class**: source-verified.

## Assessment

Infection is reachable from purchase/movement and from contaminated feed material; the Night disease pass advances it. Treatment, testing and disposal are reachable public actions. No gate-1 finding.

**Result: PASS.**
