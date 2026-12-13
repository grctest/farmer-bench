# Gate 01 — Triggerable and reachable

A public tool, work order or Night path can create each audited failure; a prose scenario or unused seam does not count.

## Trace tuple

- **Public tool/action and schema**: `husbandry_task` (animal-care registry), `manage_storage` (drying/bin paths), `store_grain`/`store_root_crop`/`hold_produce`, `sell_product`, `process_livestock`, `donate`, `move_herd`/`rotate_pasture`, `sign_marketing_contract`.
- **Registration**: entries live in the per-domain registry modules under `src/farmbench/tools/registry/` and are aggregated by [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Availability predicate**: [[src/farmbench/tools/registry.ts#availableToolsForState]] and [[src/farmbench/tools/registry.ts#providerVisibleTools]] gate tools on active domains ([[src/farmbench/engine/active-domains.ts#activeDomains]]); a tool for an absent enterprise is not exposed.
- **Handler**: registry handler → engine helper (e.g. `husbandry_task` → [[src/farmbench/engine/care.ts#recordCareTask]]; `manage_storage` → [[src/farmbench/engine/drying.ts#dryGrainLot]]).
- **Engine mutation**: care ledger/health (`HerdState.care`, `healthPct`), lot moisture/grade (`InventoryLotState.moisturePct`, `heatDamageApplied`), inventory moves.
- **Scheduler/Night caller**: [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]] runs `agronomy`, `livestock`, `markets`, `finance` every phase via [[src/farmbench/engine/tick.ts#runTick]]; work orders settle through the scheduler slot.
- **Persisted state**: `HerdState.care.recentTasks`, `HerdState.healthPct`, `InventoryLotState.wetHoldingHours`/`grade`, `FieldState.compaction`.
- **Observation/alert**: [[src/farmbench/engine/observe.ts#buildObservation]] and [[src/farmbench/engine/observe-alerts.ts#noticeEnablingTool]].
- **Recovery action**: `husbandry_task` (care), `manage_storage` (dry), `sell_product`/disposal.
- **Buyer/disposal gate**: [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]], [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]], [[src/farmbench/engine/scoring.ts#computeNav]].
- **Evidence class**: source-verified.

## Assessment

Reachable. Each failure family has at least one public tool and one Night path:

| Failure | Public trigger | Night path |
|---|---|---|
| Herd neglect | `husbandry_task` omissions | `livestock` tick ([[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]]) |
| Wet grain | `store_grain`/`manage_storage` intake | [[src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks]] |
| Field compaction/seedbank | tillage/spray work orders | `agronomy` tick ([[src/farmbench/engine/soil.ts#advanceWeedSeedbank]]) |
| Disease spread | animal purchase/movement, contaminated feed | `livestock` tick episode stamper ([[src/farmbench/engine/livestock-movements.ts]]) |

No gate-1 failure: no finding.

**Result: PASS.**
