# Stage 5 - Tool exposure: can the agent reach storage and drying before a sale?

**Question:** can the agent invoke storage and drying tools through the public dispatcher before a sale?

## What works

All required actions are registered in the public registry ([src/farmbench/tools/registry.ts](../../../src/farmbench/tools/registry.ts) spreads `storageToolEntries`, `logisticsToolEntries` and `marketsToolEntries`):

| Tool | Phase | Relevant actions | Source |
| --- | --- | --- | --- |
| `manage_storage` | M/A/E | `dry_batch`/`dry`, `aerate`, `move`, `prep_bin`, `bait`, `enter_bin`, `protect_clamp`, `refuel_dryer`, `assign_bin_observer`, `bin_prep_status`, `estimate` | [src/farmbench/tools/registry/storage.ts#storageToolEntries](../../../src/farmbench/tools/registry/storage.ts), ~2344-2404 |
| `store_grain` | M/A/E | bin entry (stamps `storedDay`/`handlingClass`) | [src/farmbench/tools/registry/storage.ts#storageToolEntries](../../../src/farmbench/tools/registry/storage.ts), ~2410 |
| `store_root_crop` | M/A/E | root storage with curing/storability | [src/farmbench/tools/registry/storage.ts#storageToolEntries](../../../src/farmbench/tools/registry/storage.ts), ~2797 |
| `get_storage_status` | `*` | read-only lot risk | [src/farmbench/tools/registry/observability.ts#get_storage_status](../../../src/farmbench/tools/registry/observability.ts) |
| `sell_spot` | E | spot sale |
| `haul_load`, `schedule_delivery`, `settle_elevator` | M/A/E | elevator path |
| `get_elevator_matrix` | `*` | buyer ranking |

- The dispatcher admits the drying arguments the handler reads: `manage_storage` fallback keys include `lotId`, `targetMoisturePct`, `availableHours`, `rateCentsPerBu`, `dryingTempC`, `structureId`, plus aeration keys `airTemperatureC`, `airflowHours`, `exchangeRatePerHour`, `relativeHumidityPct` ([src/farmbench/tools/input-schema-fallbacks.json](../../../src/farmbench/tools/input-schema-fallbacks.json)).
- The sequencing works within one day: storage/drying, haul and settlement are all M/A/E, so the agent can dry in the morning, haul in the afternoon and settle in the evening. `sell_spot` is E-only, after drying.
- The elevator path is reachable: `settle_elevator` requires the lot at the elevator (`NOT_AT_ELEVATOR` with `enablingTool: 'haul_load'`) ([src/farmbench/tools/registry/logistics.ts#settle_elevator](../../../src/farmbench/tools/registry/logistics.ts), ~1496-1525).

## What is broken or missing

### `manage_storage` cannot run at Night

Its phase is `M/A/E` ([src/farmbench/tools/registry/storage.ts#storageToolEntries](../../../src/farmbench/tools/registry/storage.ts)). Night is non-interactive with zero rounds ([src/farmbench/engine/clock.ts#PHASE_WINDOWS](../../../src/farmbench/engine/clock.ts)), so the only overnight remedy for wet grain is the `grain_dryer_controller` automation - the exact path that fails to restart the aging clock ([04-drying-recovery.md](./04-drying-recovery.md), F2). An agent that notices a wet lot in the Evening must act that Evening; there is no Night safety net it can call.

### No lot-level aging readout to decide with

`get_storage_status` accepts a `lotId` but returns only moisture/wet-hours/mycotoxin/heating for grain - no stored days, storability, storage-loss share or projected grade ([src/farmbench/tools/registry/observability.ts#get_storage_status](../../../src/farmbench/tools/registry/observability.ts), grain rows ~277-302). `manage_storage` has no `status` action at all; its action list is `estimate/prep_bin/enter_bin/dry/dry_batch/aerate/move` ([src/farmbench/tools/registry/storage.ts#estimateStorage](../../../src/farmbench/tools/registry/storage.ts), ~2107-2115).

### Enabling-tool pointers are incomplete

For a grain lot at risk the storage slice points at `manage_storage` only for silo heating, `sell_spot` for sample suspicion, otherwise `store_grain` ([src/farmbench/engine/observe-views-slices.ts#grainStorageView](../../../src/farmbench/engine/observe-views-slices.ts)). There is no pointer to `manage_storage` `dry_batch` when the grade ladder is the risk, and the `ELEVATOR_REJECTED` path does point at `manage_storage`/`dry_batch` with a target moisture ([src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries](../../../src/farmbench/tools/registry/markets-tool-sell-spot.ts), ~505-529) - so the guidance exists only after the sale is refused, not before.

## How to fix

1. Add a read-only `manage_storage` `status` action (or extend `get_storage_status`) returning `storedDays`, `storability`, `storageLossPct`, `projectedGrade30d`, `daysToNextGrade` and `recommendedAction` for every grain lot.
2. Surface `enablingTool: 'manage_storage'`, `enablingAction: 'dry_batch'`, `targetMoisturePct` on the storage observation row whenever `daysToNextGrade` is small or moisture is above the safe ceiling.
3. Consider allowing `dry_batch` (not sales or purchases) at Night, or make the Night dryer the documented and correct remedy by fixing F2.

**Evidence:** [src/farmbench/tools/registry/storage.ts#storageToolEntries](../../../src/farmbench/tools/registry/storage.ts), [src/farmbench/tools/registry.ts](../../../src/farmbench/tools/registry.ts), [src/farmbench/tools/input-schema-fallbacks.json](../../../src/farmbench/tools/input-schema-fallbacks.json), [src/farmbench/tools/registry/observability.ts#get_storage_status](../../../src/farmbench/tools/registry/observability.ts), [src/farmbench/tools/registry/logistics.ts#settle_elevator](../../../src/farmbench/tools/registry/logistics.ts). Docs: `lat.md/tool-catalog.md#Markets and logistics` lists the storage/logistics surface.
