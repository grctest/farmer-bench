# 1. Identity, catalog and discovery

## Scope anchor

`mechanical_weeder` / `Mechanical weeder`: class `weeder`, T1, 75 hp, 6.1 m,
sole operation `weed`, cash 900000¢, secondary 472500¢, lease 20250¢,
zero-day lead. Not collapsed into `row_hoe`; no duplicate ID; price triplet
consumed.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Catalog entry | `src/farmbench/catalog/data/equipment.json` lines 662-688 | `id: "mechanical_weeder"`, `name: "Mechanical weeder"`, `kind: "weeder"`, `tier: "T1"`, `mount: "tractor"`, `required_power_hp: 75`, `working_width_m: 6.1`, `capabilities: ["weed"]`, `crop_scope: []`, `purchase_price_cents: 900000`, `used_price_cents: 472500`, `lease_cents_per_month: 20250`, `lead_time_days: 0`, `working_speed_kph: null`, `acres_per_hour: null`. | source-verified |
| Catalog loader | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (line 191) | Validates schema, builds a `byId` map and throws `Duplicate machine ID: <id>` on duplicates, runs `validateMachine` (tractor-mounted implement requires `required_power_hp`), `assertNoOrphanImplements` (some tractor ≥75 hp exists), `assertOperationCoverage` (`weed` must be covered by a machine chain). | source-verified |
| Operation list | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (line 8) | Contains `'weed'` at index 5. | source-verified |
| Distinct `row_hoe` | `src/farmbench/catalog/data/equipment.json` lines 689-716 | Separate id `row_hoe`, same kind `weeder` and 6.1 m width but 400000/210000/9000¢; not merged and not the same ID. `weedToolForOrder` disambiguates by `equipmentId.includes('hoe') && !includes('weeder')`. | source-verified |
| Provider visibility | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (line 641) | `get_machinery_status` (domain `machinery`, phase `*`) publishes every catalog row's `equipmentId`, name, kind, tier, lead time, `purchasePriceCents`, `usedPriceCents`, `leaseCentsPerMonth`, `powerRequirementHp`, `workingWidthM`, capabilities. | source-verified |
| Domain availability | `src/farmbench/engine/active-domains.ts` line 19 | `machinery` domain is active whenever `state.machinery.machines.length > 0`; the standard opening fleet guarantees this. | source-verified |
| Price triplet consumption | `buy_machine` (`tools/registry/machinery.ts` ~921-937), `lease_machine` (~1833) | `purchase_price_cents` is the new price and `used_price_cents` the used price; `lease_cents_per_month` is passed to `leaseMachineCostCents`. No catalog "residual" field is used; residual/resale is derived by `fullConditionValueCents` + `resaleValueAtCondition`. | source-verified |

## End-to-end trace

- `TOOL_REGISTRY` → `machineryToolEntries` → `get_machinery_status` handler
  → pure read of `context.catalog.equipment.machines` and state fleet; no state
  mutation, no ledger posting.
- `buy_machine`/`lease_machine` resolve the catalog row by `equipmentId` and
  reject unknown ids (`UNKNOWN_EQUIPMENT`) and missing catalog
  (`CATALOG_UNAVAILABLE`).
- No duplicate registration: `machineryToolEntries` is spread once into
  `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts` line 190); the weeder is a
  catalog row, not a tool.

## Verdict

**Fully functional (source-verified)** for identity, catalog membership and
discovery. Runtime not probed.
