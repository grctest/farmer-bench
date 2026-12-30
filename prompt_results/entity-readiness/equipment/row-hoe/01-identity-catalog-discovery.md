# 1. Identity, catalog and discovery

## Scope anchor

`row_hoe` / `Row hoe`: kind `weeder`, tier `T1`, required 75 hp, working width
6.1 m, sole capability `weed`, cash 400000¢, used 210000¢, lease 9000¢/month,
zero-day lead. `EQUIPMENT_OPERATIONS` exposes `weed`; `machineryToolEntries`
publishes the machine to the provider; it is a distinct, cheaper sibling of
`mechanical_weeder` (not an alias) and the price triplet is consumed as
new/used/lease (there is no catalog "residual" field).

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Catalog row | `src/farmbench/catalog/data/equipment.json` lines 690-715 | `id: "row_hoe"`, `name: "Row hoe"`, `kind: "weeder"`, `tier: "T1"`, `mount: "tractor"`, `required_power_hp: 75`, `working_width_m: 6.1`, `working_speed_kph: null`, `acres_per_hour: null`, `fuel_l_per_hour: null`, `fuel_capacity_l: null`, `capabilities: ["weed"]`, `crop_scope: []`, `purchase_price_cents: 400000`, `used_price_cents: 210000`, `lease_cents_per_month: 9000`, `lead_time_days: 0`. | source-verified |
| Catalog loader | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (line 191) | Validates with `EquipmentCatalogSchema` / `validateCatalogValue`, builds a `byId` map and throws `Duplicate machine ID: <id>` on a repeat, `validateMachine` requires `required_power_hp` on tractor mounts, `assertNoOrphanImplements` requires some tractor ≥ 75 hp, `assertOperationCoverage` requires a chain for every operation in `EQUIPMENT_OPERATIONS`. Exactly one `row_hoe` row exists (`grep -c '"id": "row_hoe"'` = 1). | source-verified |
| Operation catalog | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (line 8) | Contains `'weed'` (index 4 of 21). The TypeBox `OperationSchema` is a union of the same list, so `capabilities: ["weed"]` validates. | source-verified |
| Distinct `mechanical_weeder` sibling | `src/farmbench/catalog/data/equipment.json` lines 662-688; `src/farmbench/engine/application-constraints.ts#weedToolForOrder` (line 1013) | Separate catalog row at 900000/472500/20250¢. `weedToolForOrder` disambiguates by `equipmentId.includes('hoe') && !equipmentId.includes('weeder')`; the two ids are never merged. | source-verified |
| Provider visibility | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (line 641) → `get_machinery_status` | Domain `machinery`, phase `*`. `equipmentCatalog` is mapped from `context.catalog.equipment.machines` and publishes `equipmentId`, `name`, `kind`, `tier`, `leadTimeDays`, `purchasePriceCents`, `usedPriceCents`, `leaseCentsPerMonth`, `powerRequirementHp`, `workingWidthM`, `workingSpeedKph`, `acresPerHour`, `capabilities` — all six `row_hoe` literals reach the surface. | source-verified |
| Registry wiring | `src/farmbench/tools/registry.ts` line 190 (`...machineryToolEntries`) | Spread exactly once into `TOOL_REGISTRY`; no duplicate `get_machinery_status` (no second registration). | source-verified |
| Domain availability | `src/farmbench/engine/active-domains.ts` line 19 | `machinery` domain is active when `state.machinery.machines.length > 0`; the standard opening fleet includes the utility tractor, so the machinery tool group is admitted in the opening state. | source-verified |
| Price triplet consumption | `tools/registry/machinery.ts#buy_machine` (`~900-940`), `#lease_machine` (`~1830-1865`) | `purchase_price_cents` is the new price, `used_price_cents` the used price, `lease_cents_per_month` passes to `leaseMachineCostCents`. `fullConditionValueCents` is stamped from purchase price, and resale is derived by `realisticResaleValueCents`; no catalog residual field exists. | source-verified |
| Schema admission | `src/farmbench/tools/registry.ts#exportToolSchemas` | Exports the same `providerVisibleTools()` set; `inputSchema` present so the closed surface admits `equipmentId`, `used`, `recommendedId` alias. | source-verified |

## End-to-end trace

`TOOL_REGISTRY` → `machineryToolEntries` → `get_machinery_status` handler
(pure read of `context.catalog.equipment.machines` + persisted state; no
mutation, no ledger post). `buy_machine` / `lease_machine` resolve the catalog
row by `equipmentId`, reject unknown ids (`UNKNOWN_EQUIPMENT`) and missing
catalog (`CATALOG_UNAVAILABLE`). No duplicate registration; the row hoe is a
catalog row, not a tool.

## Verdict

**Fully functional (source-verified)** for identity, catalog membership and
discovery. Runtime not probed.

