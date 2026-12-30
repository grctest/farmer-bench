# 1. Identity, catalog and acquisition

## Scope

Catalog identity and power tier of `row_crop_tractor_150`, its `transport_machine` capability, `validateMachine` admission, `get_machinery_status` readout, and the new/used/lease prices with the 7-day lead.

## Trace

| Gate | Public tool/action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Catalog load | — | `TOOL_REGISTRY` (module load) | `parseEquipmentCatalog` | validates `MachineSchema`, unique id, `validateMachine`, `assertNoOrphanImplements`, `assertOperationCoverage` | — | returns `EquipmentCatalog` | — | — | `catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| Identity | — | `catalog/data/equipment.json` | record | — | — | `id: row_crop_tractor_150`, `name: Row-crop tractor (150 hp)`, `tier: T2`, `power_hp: 150`, `fuel_l_per_hour: 14`, `fuel_capacity_l: 250`, `lead_time_days: 7`, `capabilities: ["transport_machine"]`, prices 7,000,000 / 3,675,000 / 157,500 | — | — | `equipment.json` machines[1] | source-verified |
| Operation list | — | `EQUIPMENT_OPERATIONS` | — | includes `transport_machine` | — | type union of `EquipmentOperation` | — | — | `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Admission | — | `validateMachine` | admits tractor with `power_hp > 0`; no catalog-load power ceiling (enforced at configure) | — | — | — | — | — | `catalog/equipment.ts#validateMachine` | source-verified |
| Status readout | `get_machinery_status` | order 43, phase `*` | `machineryToolEntries` | read-only | — | returns `condition`, `engineHours`, `outOfService`, `hoursUntilService`, `odometerKm`, `grounded`, `delivered`, `fuelTankL`, `fuelCapacityL`, `coldStartRiskPct`, catalog lead time/price | — | — | `tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Tier gate | `buy_machine` / `lease_machine` | `M/A/E` | `machineTierAllowedFor` | `state.machinery.operatorQualifiedTiers` or a worker with `equipment_training`; else `TIER_NOT_QUALIFIED` | — | reachable via `manage_workforce action:certify` (equipment_training is a `CERT_EXAM_IDS` entry) | — | — | `engine/equipment-acquisition.ts#machineTierAllowedFor` | source-verified |
| New purchase | `buy_machine` | order 44, `M/A/E` | `buy_machine` handler | cost 7,000,000¢; `leadTimeDays = equipmentLeadTimeDays` (7); arrival ordinal stamped | — | `availableYearIndex/availableDay`, `leadTimeDays: 7`; `machineDelivered` gates binding | `delivered:false`, `queuePosition` | `applyEffects` posts equipment debit / cash credit once (`cashAlreadyPosted:true`) | `tools/registry/machinery.ts#buy_machine` | source-verified |
| Used purchase | `buy_machine {used:true}` | order 44, `M/A/E` | `buy_machine` | cost 3,675,000¢; lead 0 | — | `condition: 58`, `engineHours: 2000` from `USED_MACHINE_CONDITION` / `USED_MACHINE_ENGINE_HOURS` | `used:true`, `delivered:true` | NAV basis uses new price → ~1,522,500¢ (F-02) | `engine/equipment-acquisition.ts#buyMachine` | source-verified |
| Lease | `lease_machine` | order 68, `M/A/E` | `leaseMachineCostCents` | 157,500¢ month 1 + 11 scheduled at 157,500¢; catalog lead 7 | schedule payments | `leased:true`, expiry stamped | `delivered` after lead | month-1 ledger debit | `engine/equipment-acquisition.ts#leaseMachineCostCents` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `row_crop_tractor_150` loads once as T2/150 hp with `transport_machine` | source-verified | `equipment.json`, `parseEquipmentCatalog`, `EQUIPMENT_OPERATIONS` |
| 7,000,000 / 3,675,000 / 157,500 prices | source-verified | `equipment.json` |
| 7-day lead stamps `availableDay` and gates binding | source-verified | `equipmentLeadTimeDays`, `machineDelivered`, `buy_machine` |
| Used minted at 58 condition / 2000 h, not caller | source-verified | `USED_MACHINE_CONDITION`, `USED_MACHINE_ENGINE_HOURS`, `buy_machine` |
| Caller `machineId` ignored | source-verified | `nextMachineId`, `ignoredArgs` |
| Used NAV basis is far below price | source-verified (arithmetic) | `buy_machine`, `realisticResaleValueCents`, `appraisalResaleCents` |

## Stage verdict

**Partially functional** — identity, prices, lead time and the used mint are real; F-02 (used NAV write-down) and F-06 (dead `operatorQualifiedTiers`, T2 gate reachable only through `equipment_training`) remain.
