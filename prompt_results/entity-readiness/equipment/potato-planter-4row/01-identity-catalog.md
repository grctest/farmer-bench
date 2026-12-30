# Stage 1 — Identity, catalog and discovery

**Verdict: fully present (source-verified).** The single catalog row resolves, the
operation is published, and the row is provider-visible with its lead time and
price triplet disclosed before an order.

Evidence class: **source-verified** (tree at 2026-12-29). No runtime probe was run.

## Evidence matrix

| Gate | Observation | Source symbol | Class |
|---|---|---|---|
| Exposed | One `potato_planter_4row` row with `name "Potato planter (4-row)"`, class `planter`, tier `T2`, `required_power_hp 150`, `working_width_m 3`, `acres_per_hour 3`, `capabilities ["plant"]`, `crop_scope ["potato"]`, prices `2600000` / `1365000` / `58500`, `lead_time_days 28`, `fuel_capacity_l null` | `src/farmbench/catalog/data/equipment.json` | source-verified |
| Loader | `parseEquipmentCatalog` loads and validates the row; duplicate machine ids throw `Duplicate machine ID`; tractor mount requires `required_power_hp`; orphan implements and operation coverage checked | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| Operation | `EQUIPMENT_OPERATIONS` includes `'plant'` | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Discovery | `get_machinery_status` lists catalog rows with `leadTimeDays`, `purchase_price_cents`, `used_price_cents`, `lease_cents_per_month` before acquisition | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Exposure | Machinery tools carry no `available`/`prerequisite` state gate, so they are present via `availableToolsForState` on a standard opening farm | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Scope uniqueness | Exactly one row has `id: "potato_planter_4row"`; the grain planters `planter_8row` / `planter_16row` publish an empty `crop_scope` (unrestricted), so they are not aliases. No alias entry in `TOOL_REGISTRY` points at the planter id | `src/farmbench/catalog/data/equipment.json`, `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Lead disclosed | The catalog row carries `lead_time_days: 28` and the status read echoes `leadTimeDays` before a buy/lease | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |

## Trace

- **Public tool / schema.** Read: `get_machinery_status` (no required args). Buy:
  `buy_machine { equipmentId, used?, options?, financed?, cropId?, ... }` at order 44
  (`registry/machinery.ts`). Lease: `lease_machine { equipmentId, options? }` at order 68.
  `recommendationId` is admitted by the fallback arg table
  (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`), so the
  closed buy schema accepts it.
- **Registration / availability.** All machinery tool entries are registered in
  `machineryToolEntries`; `availableToolsForState` filters only by phase, an
  optional `available(state)` predicate (none for machinery), prerequisite domain
  (none), external-labour policy (`hire_contractor` only) and the livestock-only
  set (not machinery).
- **Handler → engine.** `buy_machine`/`lease_machine` look up the catalog row by
  id via `context.catalog.equipment.machines.find(...)`; there is no hard-coded
  planter literal in the handler.
- **Price triplet consumption.** `purchase_price_cents` → `costCents`; used price
  `used_price_cents` → used purchase price; `lease_cents_per_month` → `monthlyCents`
  through `leaseMachineCostCents`. (Note: the prompt calls `1365000` a "secondary
  value"; in source it is the **used** purchase price, not a residual.)
- **Persisted state.** Machine record stores `equipmentId`, `purchaseCostCents`,
  `condition`, `engineHours`, `fullConditionValueCents`, `resaleValueCents`, optional
  lead/availability stamps, plus `calibrationDays` on the buy path.
- **Ledger / NAV.** Buy posts `equipment` debit / `cash` credit; lease posts `rent`
  debit / `cash` credit; NAV reads `machine.resaleValueCents` in `scoreFarmRun`.
- **Invariants.** `assertStateInvariants` runs post-invoke from the dispatcher and
  on every tick.

## Notes

- Provenance on the row is `estimate` / `low`; the prompt's literals are the
  current published values, not calibrated data.
- No duplicate id, no alias, no placeholder registration for this machine.