# Gate 02 — Immediate and stateful

The first effect changes a persisted health, condition, quality, contamination, capacity or liability field, not a notice or an advisory projection.

## Trace tuple

- **Public tool/action and schema**: `husbandry_task`, `manage_storage`, `store_grain`, `sell_product`.
- **Registration / availability**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]], [[src/farmbench/tools/registry.ts#availableToolsForState]].
- **Handler → engine mutation**:
  - `husbandry_task` → [[src/farmbench/engine/care.ts#recordCareTask]] writes `HerdState.care.lastFed*`/`recentTasks` and adds `spec.healthDelta` to `healthPct` (clamped 0..100 at `care.ts:583-592`).
  - `manage_storage` dry → [[src/farmbench/engine/drying.ts#dryGrainLot]] writes `moisturePct`, `grade` and the `heatDamageApplied` idempotency stamp.
  - Wet holding → [[src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks]] adds elapsed hours to `InventoryLotState.wetHoldingHours`.
  - Neglect → [[src/farmbench/engine/care.ts#careStatus]] derives `healthPenaltyPerDay` from persisted stamps, consumed by the livestock tick.
- **Scheduler/Night caller**: `livestock` and `agronomy` slots in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]].
- **Persisted state**: `HerdState.healthPct`, `HerdState.care`, `InventoryLotState.wetHoldingHours`/`moisturePct`/`heatDamageApplied`, `FieldState.compaction`.
- **Observation/alert**: [[src/farmbench/engine/observe.ts#buildObservation]].
- **Recovery action**: care/dry/dispose tools.
- **Buyer/disposal gate**: [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]] for paid recovery; [[src/farmbench/engine/scoring.ts#computeNav]] marks down the lot.
- **Exact source symbol**: [[src/farmbench/engine/care.ts#careStatus]], [[src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks]].
- **Evidence class**: source-verified.

## Assessment

Each first effect is a persisted numeric field, and any notice is downstream of it: the notice is generated from the field, never the reverse. `careStatus` computes penalties only from stored stamps and reserves; `advanceWetHoldingClocks` maps inventory to a new persisted value. No finding.

**Result: PASS.**
