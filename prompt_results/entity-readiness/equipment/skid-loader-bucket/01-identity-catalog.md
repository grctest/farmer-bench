# Stage 1 — Identity and catalog

**Verdict: Fully functional (source-verified).** Evidence class: `source-verified`.

## What is checked

`skid_loader_bucket` must be a distinct T1 `construct` machine in the shipped
catalog, loaded by `parseEquipmentCatalog` with a 0-day lead, `construct` in
`EQUIPMENT_OPERATIONS`, and exposed separately from `skid_loader` by
`get_machinery_status`.

## Trace

| Element | Value / symbol | Evidence |
|---|---|---|
| Catalog row | `src/farmbench/catalog/data/equipment.json` → `machines` entry `id: "skid_loader_bucket"`, `name: "Skid loader bucket"`, `kind: "loader"`, `tier: "T1"`, `mount: "self_propelled"`, `working_width_m: 1.8`, `purchase_price_cents: 150000`, `used_price_cents: 75000`, `lease_cents_per_month: 4000`, `capabilities: ["construct"]`, `ratedLoadT: 0.8`, `suitableConstructTasks: ["dig","lift","carry"]`, `lead_time_days: 0`, `fuel_l_per_hour: null`, `fuel_capacity_l: null` | source-verified |
| Distinct row from base loader | separate entry `id: "skid_loader"` (3,000,000¢, `ratedLoadT: 1.5`, tasks `grade/dig/lift/carry`, `fuel_l_per_hour: 5`, `fuel_capacity_l: 70`); ids are unique, enforced by `parseEquipmentCatalog` `byId` map | source-verified |
| Operation vocabulary | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` includes `'construct'` | source-verified |
| Schema | `src/farmbench/catalog/equipment.ts#MachineSchema` admits `ratedLoadT` and `suitableConstructTasks` as optional fields; `capabilities` is a non-empty unique array drawn from `EQUIPMENT_OPERATIONS` | source-verified |
| Loader | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` → `validateCatalogValue` → duplicate-id check → `validateMachine` → `assertNoOrphanImplements` → `assertOperationCoverage`; `construct` is covered by `skid_loader`/bucket/blade/forks | source-verified |
| Lead time | `equipmentLeadTimeDays` returns published `lead_time_days` (0); `buy_machine` uses `equipmentLeadTimeDays(equipment)` | source-verified |
| Public read | `src/farmbench/tools/registry/machinery.ts` `get_machinery_status` (order 43, phase `*`) maps `state.machinery.machines` one row per record with `equipmentId`, `condition`, `engineHours`, `resaleValueCents`, `attachmentId`, `configure`; the bucket is a separate record with its own `machineId` | source-verified |
| Availability | `get_machinery_status` has no state `available` predicate; it is provider-visible in every phase (`availableToolsForState` admits `'*'` tools) | source-verified |

## Schema / surface check

- `skid_loader_bucket` appears only as catalog data, never as a caller label.
  `machineCapabilityVerdict` resolves the bound row by `machine.equipmentId`
  through the loaded catalog bundle, so a caller-supplied `equipmentId` string
  cannot fabricate a capability that the catalog does not carry.
- No duplicate machine id: `buy_machine` allocates `machineId = nextMachineId(state)`.

## Observation / ledger

- No ledger or NAV effect at this stage; identity is pure catalog + persisted
  `MachineState`.

## Findings

None at this stage. (The independent self-propelled/standalone construct
behaviour of this row is reported in Stage 2/3 as SLB-H2.)
