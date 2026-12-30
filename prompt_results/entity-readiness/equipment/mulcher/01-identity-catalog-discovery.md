# 01 — Identity, catalog and discovery

## Scope

Verify the one `mulcher` catalog entry and its literals, that `EQUIPMENT_OPERATIONS`
exposes both operations, that they reach the provider surface, that neither is a shadow
alias of `mow_forage`, that `terminate_cover` is not phase-locked away, and that the three
price figures are live inputs.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Exactly one `mulcher` catalog row | Pass | source-verified | `src/farmbench/catalog/data/equipment.json` lines 582–604; `parseEquipmentCatalog` rejects duplicate ids (`src/farmbench/catalog/equipment.ts:191–215`) |
| `id: "mulcher"`, name `Mulcher`, kind `mulcher`, tier `T1` | Pass | source-verified | `equipment.json` 582–586 |
| `required_power_hp: 75`, `working_width_m: 4.6`, `acres_per_hour: 8` | Pass | source-verified | `equipment.json` 589–593 |
| `purchase_price_cents: 1200000`, `used_price_cents: 630000`, `lease_cents_per_month: 27000` | Pass | source-verified | `equipment.json` 597–599 |
| `capabilities: ["mulch", "terminate_cover"]`, `crop_scope: []`, `lead_time_days: 0` | Pass | source-verified | `equipment.json` 599–603 |
| `EQUIPMENT_OPERATIONS` contains `mulch` and `terminate_cover` | Pass | source-verified | `src/farmbench/catalog/equipment.ts:8–31` (`terminate_cover` line 15, `mulch` line 20) |
| `WORK_ORDER_OPERATIONS` contains both | Pass | source-verified | `src/farmbench/engine/scheduler/work-orders.ts:71–106` |
| Prices are live inputs (purchase/used/lease) | Pass | source-verified | `src/farmbench/tools/registry/machinery.ts#buy_machine` (cost from catalog row, lines 910–934); `lease_machine` uses `equipment.lease_cents_per_month` (lines 1836–1863) |
| Not a shadow alias of `mow_forage` | Pass | source-verified | `machinery.ts` registers no `mow_forage` alias; `mulch` has its own completion branch (`crop-operations.ts:2150`) and `mow_forage` runs `applyForageWorkOrderCompletion` |
| Not phase-locked outside one phase | Pass | source-verified | `terminate_crop` phase `M/A/E` (`field-work.ts:585–589`); generic `start_work_order` phase `M/A/E` (`scheduler.ts:347–360`); work orders settle in `createSchedulerSystem` on every phase (`scheduler/index.ts` tick handler) |
| Operation discoverable from provider schema | **Fail** | source-verified | `start_work_order` schema via `schemaWithExtraArgs` (`tools/registry/schema-extras.ts`) generates `operation: {not: null}` (`input-schema-fallbacks.ts:2029–2032`) with no enum and description at `scheduler.ts:355–358` names only fertilizing |
| Operations published as first-class tools | **No** | source-verified | neither `mulch_field` nor `terminate_cover` exists; only generic `start_work_order` and `terminate_crop` |

## End-to-end trace

- **Exposed:** `mulcher` is in the catalog bundle used by `buy_machine`/`lease_machine`
  handlers (matched by `context.catalog.equipment.machines.find`). Both operations are in
  `EQUIPMENT_OPERATIONS` and `WORK_ORDER_OPERATIONS`. `start_work_order` receives
  `operation` through a closed schema whose `operation` property is `{not: null}` rather
  than an enum, and its description does not enumerate the field operations. So the
  operation is *admitted* but not *discoverable*.
- **Reachable:** an agent that already knows the literal string `mulch` can call
  `start_work_order {operation: "mulch", fieldId, ...}` (M/A/E phases); `terminate_crop` is
  a named tool with a description that mentions failed stand or cover mix.
- **Executed:** `createOperationWorkOrder` validates the operation against
  `WORK_ORDER_OPERATIONS`, creates the order, and `start_work_order` does not force an
  activation (the caller must bind or activate).
- **Effective / Observable / Settled:** covered in stages 03, 10, 13.
- **Repeatable:** the operation is not per-year limited.

## Findings

- **MULCHER-M-02 (Medium):** `mulch` (and `terminate_cover`) cannot be discovered from the
  exposed schema; the `operation` argument is a free `{not: null}` and no tool description
  enumerates the operation vocabulary.
- **MULCHER-H-01 (High):** the mulcher is not required to run its own operations — see
  [03-work-enabled-compatibility.md](03-work-enabled-compatibility.md).

## Outcome

Catalog identity passes; discovery of the two operations is incomplete.
