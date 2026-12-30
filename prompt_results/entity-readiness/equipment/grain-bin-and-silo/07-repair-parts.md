# Stage 7 — Repair and parts

**Stage verdict: Partially functional — both repair paths exist and post cash once, but the structure path is gated on a completed construct order (F-04).**

## Evidence matrix

| Check | Result | Source | Evidence |
|---|---|---|---|
| `repair_structure` registered with schema | yes — `machineryRepair` order 46.5, `structureId`/`structure_id`, `conditionGain` | `tools/registry/machinery-repair.ts:500-520` | source-verified |
| `repairStructureToolEntries` exposed | yes (export) but zero production callers | `machinery-repair.ts:742` | source-verified (F-08) |
| cost from full-condition basis, cash posted once | yes — `costCents = basis * gainApplied / 100`, `repairs`/`cash` | `machinery-repair.ts:580-612` | source-verified |
| bounded gain per call (25 pts) | yes — `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT = 25` | `machinery-repair.ts:48`, `:568-573` | source-verified |
| `stormDamagePct` cleared only at full condition | yes | `machinery-repair.ts:592-600` | source-verified |
| partial repair honestly represented | yes — condition partial, stormDamage scaled | `machinery-repair.ts:592-600` | source-verified |
| opening / storm-damaged structure repairable immediately | **no** — requires `constructReady` + completed `construct_structure` order | `machinery-repair.ts:522-560` | source-verified (F-04) |
| failed infrastructure asset (>20) repairable | yes — `repair_infrastructure_asset` restores `conditionPct` to 100 + clears `failed`, posts `repairCostCents` once | `tools/registry/infrastructure.ts:319`; `infrastructure-assets.ts:1175-1235` | source-verified |
| a second claim in the same tick cannot mint twice | partial — `repair_structure` clears `constructReady`; `applyStructureConstruction` has per-year/per-order idempotency | `infrastructure-assets.ts:1759-1764` | source-verified |
| repair binds owner hours / contractor | via the construct work order that precedes it | `tools/registry-work-orders.ts` | source-verified |

## Trace

| Link | Symbol |
|---|---|
| Public tools | `repair_structure` (`machinery-repair.ts:502`), `repair_infrastructure_asset` (`infrastructure.ts:319`) |
| Handler | `repair_structure` inline (`:508-630`); `repair_infrastructure_asset` inline (`:340`) |
| Engine | `assetFullConditionValueCents`, `applyStructureConditionWrite`, `clearLinkedStorageFailure`, `repairInfrastructureAsset` |
| Scheduler/Night | construct work-order completion → `applyStructureConstruction` (`crop-operations.ts:1651`) |
| Persisted | `structure.condition`, `stormDamagePct`, `resaleValueCents`, `fullResaleValueCents`, `constructReady`; `asset.conditionPct`, `failed`, `lastInspected*` |
| Observation | `get_structure_status`, asset watch `enablingTool: repair_infrastructure_asset` when failed |
| Ledger/NAV | `postLedgerEntry(repairs, cash)`; `applyStructureConditionWrite` recomputes resale for NAV |
| Gaps | F-04 precondition friction; F-08 unregistered anchor |

## Notes

- `repair_structure` now also requires `constructReady`, which is only set by a
  completed `construct` work order (`infrastructure-assets.ts:1799`). An
  opening bin therefore needs `start_work_order operation=construct
  structureId=grain_bin_hopper` first — the tool names `start_work_order` in
  the refusal.
- The infrastructure path (grain_bin asset) restores the asset only, not the
  bin's structure condition.
