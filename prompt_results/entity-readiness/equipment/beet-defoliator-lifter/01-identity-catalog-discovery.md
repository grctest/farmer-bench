# Stage 1 — Identity, catalog and discovery

**Stage verdict: Fully functional.** Evidence: source-verified + committed-artifact.

## Requirement → implementation trace

| Requirement | Source authority | Evidence |
|---|---|---|
| Single catalog ID `beet_defoliator_lifter` | `src/farmbench/catalog/data/equipment.json` lines 890–916: one entry with `id`, `name: "Beet defoliator + lifter set"`, `kind: specialist`, `tier: T3`, `mount: tractor`, `required_power_hp: 200`, `working_width_m: 3`, `acres_per_hour: 2.5`, `purchase_price_cents: 8500000`, `used_price_cents: 4462500`, `lease_cents_per_month: 191250`, `capabilities: ["harvest"]`, `crop_scope: ["sugar_beet"]`, `lead_time_days: 42` | committed-artifact |
| Catalog loads exactly one validated entry | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`: schema-validates, rejects duplicate IDs (`TypeError Duplicate machine ID`), checks tractor implement power, headers, operation coverage; `#loadEquipmentCatalog` reads `data/equipment.json` | source-verified |
| `harvest` is a published operation | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` includes `'harvest'` (line 17); `OperationSchema` is a union of it; `#assertOperationCoverage` requires a chain for every operation | source-verified |
| Provider-visible discovery | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` maps `context.catalog.equipment.machines` into `equipmentCatalog` including `cropScope`, `powerRequirementHp`, `workingWidthM`, `workingSpeedKph`, `acresPerHour`, `capabilities`, prices and `leadTimeDays`; registered once via `machineryToolEntries` → `TOOL_REGISTRY` (`tools/registry.ts:189`) | source-verified |
| No alias/duplicate collapse | Only one `beet_defoliator_lifter` row in `equipment.json`; the only other source mention is `machinery.ts#EQUIPMENT_LIFTING_CROP` mapping it to `sugar_beet`. Potato lifter is a separate ID (`potato_lifter`-family row at 870–889) | source-verified |

## Complete loop trace

- **Exposed**: exactly one registry entry; `get_machinery_status` (order 43, domain `machinery`, phase `*`) is provider-visible and exported through `providerVisibleTools()`/`exportToolSchemas()`. ✅
- **Reachable**: no active-domain gate on `machinery`; `availableToolsForState` checks phase/`available`/prerequisite/agent-admission only; status tool has phase `*`. ✅ (runtime not re-probed)
- **Executed**: handler reads `context.catalog`, not caller labels; no mutation. ✅
- **Effective**: the identity/capability/scope/price triplet that downstream handlers consume is published truthfully. ✅
- **Observable/recoverable**: prices, lead, scope and capacity are disclosed in `equipmentCatalog`; unknown equipment returns `UNKNOWN_EQUIPMENT`/`CATALOG_UNAVAILABLE`. ✅
- **Settled/durable**: catalog rows are committed artifacts, not mutable run state. ✅
- **Repeatable**: deterministic catalog; `parseEquipmentCatalog` runs at load. ✅

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `catalog/data/equipment.json:891–916` | exact literals, single row | committed-artifact |
| `catalog/equipment.ts#parseEquipmentCatalog` | uniqueness + schema validation | source-verified |
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | `harvest` published | source-verified |
| `tools/registry/machinery.ts#get_machinery_status` | provider-visible discovery incl. scope/prices/lead | source-verified |
| `tools/registry.ts#machineryToolEntries` spread | one registration | source-verified |

## Findings

None. The `working_speed_kph` field is `null` for this set, so discovery correctly reports `workingSpeedKph: null`; capacity is the published flat 2.5 ac/h (see stage 6), not an advertised speed.
