# 01 — Identity, catalog and discovery

## Verdict for this stage

**Partially functional.** One catalog row with the right identity and exact crop
scope is loaded and published; its `cut_flowers` capability is not a schedulable
work-order operation (see [04](04-crew-qualification-per-cut-labour.md) and
[findings-and-fixes.md](findings-and-fixes.md)).

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Single `flower_cutter` row | `src/farmbench/catalog/data/equipment.json` | 1 row, id `flower_cutter` | source-verified |
| Display name | `equipment.json` `name` | "Flower cutting bar and bunching wagon" | source-verified |
| Class / hp / width / rate | `equipment.json` | `kind:"mower"`, `mount:"tractor"`, `required_power_hp:55`, `working_width_m:2.4`, `acres_per_hour:2.5`, `tier:"T1"` | source-verified |
| Capabilities / operations | `equipment.json` `capabilities` | `["harvest","cut_flowers"]` | source-verified |
| Exact crop scope | `equipment.json` `crop_scope` | `["cut_flowers","sunflower_flowers"]` (not `any`, not empty) | source-verified |
| Cash / used / lease triplet | `equipment.json` | `purchase_price_cents:850000`, `used_price_cents:450000`, `lease_cents_per_month:19000` | source-verified |
| Lead time | `equipment.json` | `lead_time_days:7` | source-verified |
| Schema admits values | `MachineSchema` (`src/farmbench/catalog/equipment.ts`) | `kind` union includes `mower`; `capabilities` from `EQUIPMENT_OPERATIONS` includes `cut_flowers`; `crop_scope` from `CROP_IDS` includes both flowers | source-verified |
| Catalog parse | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (line 191) | validates one row; `validateCatalogValue` loaded in tests | source-verified |
| Equipment operation vocabulary | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | includes `cut_flowers` | source-verified |
| Work-order vocabulary | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | does **not** include `cut_flowers` or `cut_stems` | source-verified |
| Tool publication | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (line 641) | registers `buy_machine`, `lease_machine`, `configure_machine`, `sell_machine`, `repair_machine`, `lay_up_machine`; no shadow registration of the cutter | source-verified |
| Provider visibility | `src/farmbench/tools/registry.ts#providerVisibleTools` / `#exportToolSchemas` | admitted tools are exported; `machineId` is not caller-authoritative | source-verified |

## Trace

1. **Catalog → schema.** `parseEquipmentCatalog` (`equipment.ts:191`) validates the
   `machines` array with `MachineSchema`. The row carries `capabilities: ["harvest",
   "cut_flowers"]`, so the capability is part of the loaded catalog object.
2. **Catalog → equipment operations.** `EQUIPMENT_OPERATIONS` (`catalog/equipment.ts:12`)
   is the closed union accepted by `OperationSchema`; `cut_flowers` is a member. The
   flower cutter's capability list therefore validates.
3. **Catalog → crop scope.** `crop_scope` is validated against `CROP_IDS`
   (`catalog/schemas.ts`), which includes `cut_flowers` and `sunflower_flowers`.
   `catalog/loader.ts` rejects an unknown crop id in `crop_scope`.
4. **Catalog → tool surface.** `machineryToolEntries` exposes `buy_machine`,
   `lease_machine`, `configure_machine` (crop-scope check against a crop arg),
   `sell_machine` (direct sale), `machine_auction` entries, `repair_machine` and
   `lay_up_machine`. None of these registers a second `flower_cutter` entry.
5. **Gap.** `newEquipmentCatalog.machines` gives `flower_cutter` a capability
   `cut_flowers` that no `WORK_ORDER_OPERATIONS` entry names. Any flower cut must be
   booked as `operation: "harvest"` (which is what
   `registry-work-order-harvest.ts#createHarvestWorkOrder` does). See FC-F2.

## Stage classification

- **Exposed:** yes — one registry entry, one catalog row, provider-visible asset.
- **Reachable:** yes — the row is in the opening catalog and `buy_machine` / `lease_machine` find it by id.
- **Executed / Effective:** partial — the implement is acquired/configured, but the
  distinct `cut_flowers` operation is not schedulable (harvest substitutes).
