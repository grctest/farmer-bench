# Stage 1: Identity, catalog and discovery

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Catalog entry | `src/farmbench/catalog/data/equipment.json:636-661` — exactly one `lime_capable_spreader`: name "Lime-capable spreader", kind `spreader`, T1, tractor mount, `required_power_hp` 75, `working_width_m` 12.2, `working_speed_kph` null, `acres_per_hour` null, purchase 2400000, used 1260000, lease 54000, `capabilities: ["fertilize"]`, `lead_time_days` 7. |
| Loader/validator | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` rejects a duplicate id and validates the row; `spreader` is in `EquipmentKindSchema` (`equipment.ts:46`). |
| Operation authority | `#EQUIPMENT_OPERATIONS` includes `fertilize` (`equipment.ts:11`); `assertOperationCoverage` requires a chain for it. |
| Exposed tool surface | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`: `get_machinery_status` publishes the catalog row with `leadTimeDays`, prices and width; `buy_machine`/`lease_machine` resolve it by `equipmentId`; `apply_lime` prices the lime variant. |
| Availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` / `#providerVisibleTools`; no placeholder flag on these entries. |
| Duplicate/shadow check | One row in the JSON; the loader throws on a second id. |
| Persisted state | Machine id issued by `nextMachineId`; caller ids echoed in `ignoredArgs`. |
| Observation | `get_machinery_status` `equipmentCatalog` (lead time, prices, width, capabilities). |
| Ledger / NAV | None in this stage. |
| Evidence class | source-verified. |

## Assessment

The row is unique and carries the expected literals. The kind is the shared
`spreader` class (not a dedicated lime kind), but lime capability is a
catalog-plus-kit property, not an identity: `fertilize` is in the row's
capabilities and the `lime_spreader_kit` option is gated on that capability.
The seven-day lead is visible to the agent before purchase through
`get_machinery_status` (`leadTimeDays`), and the price triplet is consumed as
purchase price, used listing price and monthly lease rate (stage 2).

## Gaps

None.
