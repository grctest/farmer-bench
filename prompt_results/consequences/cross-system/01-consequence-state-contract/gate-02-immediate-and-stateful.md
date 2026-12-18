# Gate 2 — Immediate and stateful

**Required proof:** the first effect changes a persisted health, condition, quality, contamination, capacity or liability field.

**Verdict: Fully functional** (source-verified).

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action:treat` / `action:feed` / `action:water` (`src/farmbench/tools/livestock/livestock.ts`) · `manage_storage action:dry_batch` (`src/farmbench/tools/registry/storage.ts`, `dryGrainLot` wiring) |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `#availableToolsForState` (livestock domain prerequisite via `hasDomain(state,'livestock')`) |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` · `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` · `src/farmbench/tools/registry/storage.ts` `manage_storage` entry (inline `invoke`, line 2354) |
| Engine mutation | `src/farmbench/engine/care.ts#recordCareTask` writes `HerdCareState.lastFed*`/`lastWaterCheck*`/`recentTasks` and clamped `healthPct` · `src/farmbench/engine/livestock-health.ts#recordTreatment` appends a `TreatmentRecord` with `startedTick` + `withdrawalTicks` · `src/farmbench/engine/drying.ts#dryGrainLot` writes `moisturePct`, `quantity`, `grade`, `heatDamageApplied` |
| Scheduler/Night caller | Night `livestock` system (`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`) reads care state and writes health/mortality debt; `agronomy` advances the wet clock (`src/farmbench/engine/storage-logistics.ts` wet-holding advance) |
| Persisted state | `HerdState.healthPct`, `HerdState.care`, `HerdState.treatments` · `InventoryLotState.moisturePct`, `grade`, `heatDamageApplied` |
| Observation/alert | `careOverdueNotice` emitted by the livestock tick when `careStatus(...).healthPenaltyPerDay > 0`; `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` publishes withdrawal ticks and sale-gate state |
| Recovery action | further care chores (`recordCareTask`), `recordTreatment`, `dryGrainLot` |
| Buyer/disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` reads treatments; `src/farmbench/engine/drying.ts#effectiveGradeForLot` reads lot state |
| Ledger/NAV settlement | treatment/vet fees post through `src/farmbench/engine/ledger.ts#postLedgerEntry`; NAV reads herd value and lot value in `src/farmbench/engine/scoring.ts#collectRawSums` |
| Exact source symbol | `src/farmbench/engine/care.ts#recordCareTask`; `src/farmbench/engine/livestock-health.ts#recordTreatment`; `src/farmbench/engine/drying.ts#dryGrainLot` |
| Evidence class | source-verified |

## What the first effect is

- A `treat` call persists a withdrawal record on the herd before any sale can run: `TreatmentRecord { id, groupId, product, startedTick, withdrawalTicks }` (`src/farmbench/engine/livestock-health.ts#TreatmentRecord`). The gate reads the record, not the tool's response.
- A `feed`/`water` call persists care stamps; the next Night derives `careStatus` from those stamps (`src/farmbench/engine/care.ts#careStatus`), so neglect is a consequence of persisted omissions.
- A `dry_batch` call persists moisture/grade/heat-damage on the lot; no caller-supplied moisture or grade is read (`src/farmbench/engine/drying.ts#dryGrainLot`, `#dryingHeatDamageApplies`).

## Boundary

Handler responses are not the state: the dispatcher commits only the returned `FarmState` after `assertStateInvariants` (`src/farmbench/runner/dispatcher.ts#invokeToolCore`). A handler that returns a notice without a state write cannot create a consequence.
