# Stages 1-4: identity/acquisition, capability, conditions, settings

## Evidence matrix

| Stage | Tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 Identity | `build_root_storage` (`capacityUnit`/`unit`, `capacity`, optional `structureId`) | **operations** domain, order 59.7 (`operations.ts:497-504`) | `operations.ts` invoke (505) | appends `StructureState` | none | `state.structures` | build data | `fundRootStore` `structures` debit / `cash` credit | `storage-logistics.ts#nextRootStructureId` (194) | source-verified |
| 1 Auto-create | `store_root_crop` | storage domain | `storage.ts#findOrCreateRootStructure` (259) | may build a store | n/a | `state.structures` | enablingTool `build_root_storage` | `fundRootStore` | `storage.ts` (2361-2432) | source-verified |
| 2 Capability | `store_root_crop`, `manage_storage move` | storage domain | `storage.ts` (2204), `rootMoveResult` (439) | assigns lot; capacity in cwt | Night | `rootOccupancyCwt` | `INVALID_ROOT_STRUCTURE`, `UNSAFE_STORAGE` | none | `storage-logistics.ts#rootQuantityCwt` (142), `#rootOccupancyCwt` (253) | source-verified |
| 3 Conditions | Night decay | every ruleset | agronomy Night | `advanceStoredCropQuality` | `agronomy.ts:2138-2144` | lot quantity/value/grade, `storageLossPct` | frost notices (2151) | n/a (not traced) | `crop-quality.ts#advanceStoredCropQuality` (1218) | source-verified |
| 4 Settings | `configure_root_store` | storage domain (`storage.ts:2604`) | `storage.ts` invoke | `ventilationOn`, holding temp/RH | Night reads | `storageQuality` fields | status view | none | `storage-state.ts#InventoryStorageQualityState` (204-280) | source-verified (presence only) |

## Trace notes

**Stage 1 - identity and acquisition (partial).** The one creation path emits
`ROOT-STORAGE-<n>`; `nextRootStructureId` only *skips* the legacy `ROOT-STORE-<n>` prefix if
it already exists and never produces it (`storage-logistics.ts:194-208`). The build tool
prices from the calibrated band via `rootStoreBuildQuoteCents`
(`storage-logistics.ts:173-191`), refuses insufficient cash
(`operations.ts:525-531`), enforces owner hours against a 16-hour day
(`operations.ts:532-547`) and refuses a duplicate id (`operations.ts:553-555`). It is
registered in the **operations** domain, not storage.

**Stage 2 - capability and compatibility (functional).** Root weight units are converted
to hundredweight for capacity checks (`rootQuantityCwt`, `storage-logistics.ts:142-153`);
`rootOccupancyCwt` sums occupied cwt excluding the in-flight lot (253-269). A grain lot
moved into a root structure is refused with `INVALID_ROOT_STRUCTURE` when the destination
is not a root unit (`storage.ts:446-457`), and overfill returns `UNSAFE_STORAGE` with the
overflow in derived bushel-equivalent (`storage.ts:469-489`). Capacity is read from the
persisted structure, not a caller number.

**Stage 3 - best/worst conditions (partial).** At Night `advanceStoredCropQuality` prices
root lots from elapsed lot-days: `idealMonthlyLoss` from `storability`
(`crop-quality.ts:1414-1418`), a potato cellar multiplier from temp/RH/bruise/rot
(1435-1442), a clamp-condition multiplier (1443-1446), a structure-condition factor
(1454-1457), and a ventilation factor (1458). Sugar-beet sugar/tare decay from clamp
conditions (1540-1567). Frost exposure runs separately (`agronomy.ts:2145-2153`).

**Stage 4 - settings (partial).** `holdingTempC`, `holdingRhPct`, `ventilationOn` and
`clampCondition` are persisted and read by the decay path. There are, however, no distinct
cure-phase (13-16 C, 10-14 d) and hold-phase (4-10 C, 90-95% RH, 7-14 d) timers - the
decay is a single elapsed-day curve keyed off the stored day
(`crop-quality.ts:1330-1332`).
