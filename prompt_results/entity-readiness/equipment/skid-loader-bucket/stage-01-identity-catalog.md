# Stage 1 - Identity and catalog

Verdict: **Pass** (source-verified). The attachment is one distinct catalog machine
with its own id, price triplet, 1.8 m width, 0.8 t rating, `construct` capability
and a 0-day lead time; it is not a configured state of `skid_loader`.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| `skid_loader_bucket` exists exactly once with name "Skid loader bucket" | `src/farmbench/catalog/data/equipment.json` machine row (`id: skid_loader_bucket`); duplicate ids rejected by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (`Duplicate machine ID`) | source-verified |
| T1, `kind: loader`, `mount: self_propelled`, `working_width_m: 1.8`, `ratedLoadT: 0.8` | `equipment.json` row; schema fields in `src/farmbench/catalog/equipment.ts#MachineSchema` | source-verified |
| Prices: 150,000c new / 75,000c used / 4,000c month lease | `equipment.json` `purchase_price_cents`, `used_price_cents`, `lease_cents_per_month` | source-verified |
| Capability `construct`; `construct` is a published operation | row `capabilities: ["construct"]`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` contains `construct` (line 28) | source-verified |
| 0-day lead time | `equipment.json` `lead_time_days: 0`; consumed by `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` | source-verified |
| Construct sub-tasks `dig/lift/carry` | row `suitableConstructTasks`; `src/farmbench/engine/application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY.skid_loader_bucket = ['dig','lift','carry']` | source-verified |
| Exposed separately from `skid_loader` | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (order 43) returns `equipmentCatalog` from every catalog row keyed by `equipmentId` and `machines` from owned fleet records separately | source-verified |
| No separate power requirement | `power_hp: null`, `required_power_hp: null`; `mount: self_propelled` | source-verified |

## Trace

Provider tool `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:655`,
domain `machinery`, phase `*`) reads `context.catalog.equipment.machines` and
projects `equipmentId`, name, kind, tier, lead time, prices, lease, crop scope,
power requirement, width, speed, acres/hour and capabilities. There is exactly
one registry entry for that tool (`machineryToolEntries`), so the bucket appears
once in the catalog list and once in the owned-machines list after purchase.
No placeholder or shadow registration exists for the bucket id.

Observation of the row does not require ownership; the row is static catalog
truth and carries no state. Persistence/invariants: catalog rows are immutable
per run and hashed into provenance by `src/farmbench/catalog/loader.ts#hashCatalogBundle`.

## Gaps

None at this stage. The row is a real literal, the scope is exact (empty crop
scope is valid because `construct` is not a crop operation), and the width and
rating are state-independent catalog values.
