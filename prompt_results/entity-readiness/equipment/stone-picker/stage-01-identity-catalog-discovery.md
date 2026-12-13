# Stage 1: Identity, catalog and discovery

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Catalog entry | `src/farmbench/catalog/data/equipment.json:609-634` — one `stone_picker` row: name "Stone picker", kind `stone_picker`, tier T1, mount tractor, `required_power_hp` 75, `working_width_m` 2.4, `working_speed_kph` null, `acres_per_hour` 3, `purchase_price_cents` 1500000, `used_price_cents` 787500, `lease_cents_per_month` 33750, `capabilities: ["stone_pick"]`, `lead_time_days` 0. |
| Loader/validator | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (duplicate-id check and `validateMachine`); `EquipmentKindSchema` includes `stone_picker` at `equipment.ts:50`. |
| Operation authority | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` includes `stone_pick` (`equipment.ts:21`); `assertOperationCoverage` requires a machine chain for it. |
| Exposed tool surface | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `get_machinery_status` publishes every catalog row (`equipmentCatalog`) and `buy_machine`/`lease_machine` resolve it by `equipmentId`. |
| Availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` / `providerVisibleTools`; no placeholder flag on the machinery entries. |
| Persisted state | Machine identity is issued by `nextMachineId`; a caller `machineId` is echoed in `ignoredArgs` (`machinery.ts:922-936`). |
| Observation | `get_machinery_status` returns condition, hours, service clock, lease state and the catalog row. |
| Ledger / NAV | No acquisition in this stage. |
| Evidence class | source-verified. |

## Assessment

There is exactly one catalog row with the id `stone_picker`, and it is not
collapsed into a generic tillage/cultivator entry: its kind is the dedicated
`stone_picker` literal and its capability list is exactly `stone_pick`. The
catalog loader rejects a duplicate id, so a shadow row cannot be appended.
`stone_pick` is a first-class member of `EQUIPMENT_OPERATIONS`, so the coverage
assertion would fail if the picker row disappeared. T1/75 hp is the catalog
literal; no code upgrades the tier or power requirement.

The price triplet is consumed as price / used price / monthly lease by the
`buy_machine` and `lease_machine` handlers (stage 2), not as three synonyms.

## Gaps

None.
