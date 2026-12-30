# 01 — Identity, catalog and discovery

Stage verdict: **Fully functional (source-verified)**.
This stage is static catalog and exposure; no runtime probe was performed.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Single catalog entry | one `stone_picker` row, no duplicate id | `src/farmbench/catalog/data/equipment.json` (`id: "stone_picker"`); `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` rejects duplicate ids | source-verified / committed-artifact |
| Display name | `Stone picker` | catalog row `name` | committed-artifact |
| Kind / tier / mount | `stone_picker` / `T1` / `tractor` | catalog row | committed-artifact |
| Power requirement | `required_power_hp: 75`, `power_hp: null` | catalog row | committed-artifact |
| Geometry / rate | `working_width_m: 2.4`, `working_speed_kph: null`, `acres_per_hour: 3` | catalog row | committed-artifact |
| Sole operation | `capabilities: ["stone_pick"]` | catalog row | committed-artifact |
| Operation enum | `stone_pick` in `EQUIPMENT_OPERATIONS` | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Price triplet | purchase 1,500,000¢, used 787,500¢, lease 33,750¢ | catalog row | committed-artifact |
| Lead time | `lead_time_days: 0` | catalog row | committed-artifact |
| Operation coverage | `assertOperationCoverage` passes for `stone_pick` because the picker is `mount: tractor` | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` -> `assertOperationCoverage` | source-verified |
| Orphan check | tractor fleet has 75 hp and 150 hp units ≥ 75 | `assertNoOrphanImplements`; `equipment.json` `utility_tractor_75`, `row_crop_tractor_150` | source-verified |
| MachineKind enum | `stone_picker` literal allowed | `src/farmbench/catalog/equipment.ts` `EquipmentKindSchema` | source-verified |
| Provider visibility | catalog is read through `handleContext.catalog`; no per-equipment whitelist hides it | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`buy_machine` / `lease_machine` read `context.catalog.equipment.machines`) | source-verified |
| No shadow entry | only one catalog row has `capabilities: ["stone_pick"]`; no code synthesizes a second `stone_picker` | catalog scan + `src/farmbench/catalog/equipment.ts` | source-verified |
| Not silently upgraded | tier/power literals read from catalog; no code mutates the row | `buy_machine` / `lease_machine` read `equipment.tier`, `power_hp`, `required_power_hp` directly | source-verified |
| Price triplet wired | `purchase_price_cents` and `used_price_cents` feed `buy_machine`; `lease_cents_per_month` feeds `lease_machine` via `leaseMachineCostCents` | `src/farmbench/tools/registry/machinery.ts#buy_machine`, `#lease_machine`; `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | source-verified |

## End-to-end trace

1. **Registration / exposure** — the catalog entry is not itself a tool. Discovery
   happens through the acquisition tools: `buy_machine` (`order: 44`,
   `phase: 'M/A/E'`) and `lease_machine` (`order: 68`, `phase: 'M/A/E'`) in
   `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`.
2. **Schema** — both use `schemaWithExtraArgs` so the provider schema exposes
   `equipmentId`, `used`, `financed`, `attachmentId` (via alias map), etc.;
   `equipmentId` is read by `stringArg` and looked up in `context.catalog.equipment`.
3. **Availability** — `availableToolsForState` filters only by phase, `available`
   predicate, `prerequisite` domain and the livestock-only set. `buy_machine`
   has no `available` predicate and no livestock-only restriction, so the picker
   is reachable on any farm state. Evidence: `src/farmbench/tools/registry.ts#availableToolsForState`.
4. **Handler → catalog read** — `buy_machine` finds the row by `id === equipmentId`,
   returning `UNKNOWN_EQUIPMENT` if the catalog is present and the id misses.
5. **Validation** — `parseEquipmentCatalog` rejects duplicate machine ids,
   orphan tractor implements, and missing operation coverage; the current JSON
   satisfies all three.
6. **Operation authority** — `EQUIPMENT_OPERATIONS` (type
   `EquipmentOperation`) is the closed operation set; `stone_pick` is a member.
   `WORK_ORDER_OPERATIONS` in `src/farmbench/engine/scheduler/work-orders.ts`
   also contains `stone_pick`, so it is a real work-order operation.

## Observations / alerts

No dedicated identity alert is needed; `buy_machine`/`lease_machine` echo the
machine record and `get_observation` machine fields include the catalog-backed
`equipmentId`. Evidence: `src/farmbench/engine/observe-views.ts` machine view.

## Settlement / invariants

Acquisition only; no ledger posting at catalog load. Machine `machineId` is
allocated from `nextMachineId` and cannot be caller-forged
(`ignoredArgs: ['machineId']`). `assertStateInvariants` validates the machine
seam.

## Residual gap

`working_speed_kph` is `null`, so the published `acres_per_hour: 3` is the
authoritative rate and is not actually derivable from width × speed. See F-06
in `findings-and-fixes.md` and stage 06.
