# 1. Identity, catalog and discovery

## Scope

One catalog entry: id `potato_harvester_2row`, name "Potato harvester (2-row trailed)", class `specialist`, tier T2, `mount: tractor`, `required_power_hp: 150`, `working_width_m: 1.8`, `acres_per_hour: 2`, sole capability `harvest`, spec `crop_scope: ["potato"]`, `purchase_price_cents: 6800000`, `used_price_cents: 3570000`, `lease_cents_per_month: 153000`, `lead_time_days: 35`, `fuel_capacity_l: null`.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Single catalog entry with exact literals | `src/farmbench/catalog/data/equipment.json` lines 864–890 (`potato_harvester_2row`) | source-verified | Pass — all literals match exactly |
| Catalog validated with the closed machine schema | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (line 191), `MachineSchema` (line 67) | source-verified | Pass — `harvest` is in `OperationSchema`; `specialist` in `EquipmentKindSchema`; `tractor` in `MountSchema` |
| `EQUIPMENT_OPERATIONS` exposes `harvest` | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (line 8, `'harvest'` at line 18) | source-verified | Pass |
| No duplicate or alias collapses it into a combine/beet lifter | `equipment.json` scan; only `potato_planter_4row` (837) and `potato_harvester_2row` (864) are potato entries | source-verified | Pass — one potato harvester row; no alias table entry for it |
| Published provider-side | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (line 641) → `get_machinery_status` `equipmentCatalog` projection (lines 686–698) | source-verified | Pass — `equipmentId`, `name`, `kind`, `tier`, `leadTimeDays`, `purchasePriceCents`, `usedPriceCents`, `leaseCentsPerMonth`, `cropScope`, `powerRequirementHp`, `workingWidthM`, `workingSpeedKph`, `acresPerHour`, `capabilities` |
| Visible to an agent session | `src/farmbench/tools/registry.ts#providerVisibleTools` (line 1006), `#availableToolsForState` (line 1092), `#exportToolSchemas` (line 1208) | source-verified | Pass — machinery tools are phase `M/A/E` or `*`, no prerequisite/state gate excludes them |
| Price triplet consumed | `buy_machine` reads `purchase_price_cents`/`used_price_cents` (`src/farmbench/tools/registry/machinery.ts` 889, 912); `lease_machine` reads `lease_cents_per_month` (1811) | source-verified | Pass — though `used_price_cents` is a used market price, not a residual; residual is `fullConditionValueCents` (see HARV-04) |
| `lead_time_days` survives load | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` (663) | source-verified | Pass — returns 35 |

## End-to-end trace

- **Public tool/action**: `get_machinery_status` (`action: 'status'`, phase `*`) returns the `equipmentCatalog` row; `buy_machine` (`action: 'buy'`), `lease_machine` (`action: 'lease'`) read the same row.
- **Schema**: `buy_machine` accepts `equipmentId` plus `used`, `financed`, `options`, `cropId`, `recommendationId`, `machineId`; `recommendationId` is admitted through `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (line 1594) with snake_case normalization.
- **Handler → engine**: `buy_machine` finds the row in `context.catalog.equipment.machines`, then `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (line 49) appends the unique `machineId` and posts the asset/cash ledger leg. Ids come from `nextMachineId` (never caller-supplied).
- **Scheduler/Night**: `src/farmbench/engine/machinery-system.ts#applyDeliveryNotices` emits a once-keyed `MACHINE_DELIVERED` notice when `machineAvailableOrdinal` equals today; `machineAvailableOrdinal`/`machineDelivered` (`machinery.ts` 742/751) gate dispatch.
- **Persisted state**: `state.machinery.machines[]` (`MachineState` with `equipmentId`, `condition`, `engineHours`, `resaleValueCents`, `fullConditionValueCents`, `leadTimeDays`, `availableYearIndex/Day`).
- **Observation/alert**: `get_machinery_status` per-machine projection (fed by `buildObservation`); no alias entry exists.
- **Ledger/NAV**: asset debit/cash credit in `buy_machine`; scoring sums `machine.resaleValueCents` (`src/farmbench/engine/scoring.ts#scoreFarmRun`, line 862).
- **Invariants**: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 256) validates machine records; post-invoke check in `src/farmbench/runner/dispatcher.ts` line 1660.

## Verdict

**Fully functional** (for identity/catalog discovery). No identity, alias or duplicate defect found.

## Gaps noted in other stages

- The `used_price_cents` is consumed as a purchase price only; the used-unit NAV basis is computed through the shared appraisal and produces an immediate write-down (HARV-04).
