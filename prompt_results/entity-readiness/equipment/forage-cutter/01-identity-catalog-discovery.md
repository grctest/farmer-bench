# Stage 1: Identity, catalog and discovery

**Stage verdict: Fully functional.** Evidence classes: **source-verified** (current `src/`), **committed-artifact** (catalog JSON). No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | One `forage_cutter` row in `equipment.json`; `parseEquipmentCatalog` rejects duplicate ids and validates the row; no shadow alias. |
| Reachable | PASS | Catalog is loaded for every tool context; `machineryToolEntries` is spread once into `TOOL_REGISTRY`; `TOOL_BY_NAME` throws on duplicates. |
| Executed | PASS | `parseEquipmentCatalog` validates the row at load; `assertOperationCoverage` requires a machine chain for every operation. |
| Effective | PASS | All four capabilities and exact crop scope are consumed by gates (see stage 3); the three price figures feed buy/lease handlers (stage 2). |
| Observable and recoverable | PASS | `get_machinery_status`/catalog views publish id, name, kind, tier, capabilities, crop scope and prices; unknown id returns `UNKNOWN_EQUIPMENT` with `CATALOG_UNAVAILABLE` distinction. |
| Settled and durable | PASS | Identity is stamped from the persisted issued-id set (`nextMachineId`), never from a caller `machineId`. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed; arithmetic on catalog literals only. |

## Complete trace

- **Public tool/action & schema:** no dedicated "identity" tool; discovery is through `get_machinery_status` and catalog-backed reads registered in `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts`, order 43 = status). Provider schema is generated from `fallbackArgKeysFor` with alias-normalized keys (`src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`).
- **Registration & availability:** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (spread at line 189) → `TOOL_BY_NAME` frozen index (line 908, throws on duplicate) → `providerVisibleTools()` (line 968) → `exportToolSchemas()` (line 1157). Entries are phase `M/A/E` or `'*'`; no placeholder flag on machinery tools.
- **Handler / engine mutation:** none for identity; the catalog row is read-only input.
- **Loader / invariants:** `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (line 191) uses `EquipmentCatalogSchema`/`MachineSchema` (`additionalProperties: false`), rejects duplicate machine ids (line 199), validates tractor-mounted required hp (line 238) and rejects orphan implements (line 262). `EQUIPMENT_OPERATIONS` (line 8) is the closed operation union; `assertOperationCoverage` (line 283) requires a chain for each.
- **Persisted state:** catalog is committed data; `src/farmbench/catalog/data/equipment.json` row `forage_cutter` is a **committed-artifact**.
- **Observation / alert:** `buildObservation` publishes catalog-derived machine status; enabling hints resolve through `resolveEnablingTool`.
- **Ledger / NAV settlement:** none at discovery; valuation in stage 11.

## Entity-specific literals (all source-verified / committed-artifact)

| Literal | Required | Found in `equipment.json` |
|---|---|---|
| id | `forage_cutter` | `forage_cutter` |
| name | `Forage cutter/mower` | `Forage cutter/mower` |
| kind / tier / mount | `mower` / `T1` / tractor | exact match |
| `required_power_hp` | 75 | 75 |
| `working_width_m` | 4.6 | 4.6 |
| `acres_per_hour` | 5.5 | 5.5 |
| `lead_time_days` | 7 | 7 |
| capabilities | harvest, terminate_cover, mow_forage, rake_forage | exact set, no extras |
| `crop_scope` | `[alfalfa, cover_mix]` | exact, not `any` |
| `purchase_price_cents` | 1,200,000 | 1,200,000 |
| `used_price_cents` | 630,000 | 630,000 |
| `lease_cents_per_month` | 27,000 | 27,000 |

`EQUIPMENT_OPERATIONS` exposes all four operation literals (lines 14, 17, 23, 24). `parseEquipmentCatalog` loads exactly one entry with these literals; duplicate id detection and `assertNoOrphanImplements` confirm the 75 hp requirement is satisfied by the opening `utility_tractor_75` (75 hp).

## Findings

None at this stage. Back to the [pack index](README.md).
