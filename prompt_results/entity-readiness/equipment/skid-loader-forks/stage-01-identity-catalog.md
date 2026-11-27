# Stage 1 — Identity and catalog (`skid_loader_forks`)

**Stage verdict:** Fully functional. All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Distinct T1 `construct` catalog machine, 0-day lead, `Skid loader pallet forks`, 1.2 m, 165,000¢ new / 82,500¢ used / 4,400¢ per month | `catalog/data/equipment.json:493-518` | source-verified | Exposed | Pass — all prompt literals match; `kind: loader`, `mount: self_propelled`, `fuel_l_per_hour: null`, `fuel_capacity_l: null` |
| `parseEquipmentCatalog` loads and validates the row | `catalog/equipment.ts#parseEquipmentCatalog:176-209`, `#validateMachine:212-244` | source-verified | Executed | Pass — duplicate-id rejection, self-propelled T1 row accepted |
| `construct` is a published operation | `catalog/equipment.ts#EQUIPMENT_OPERATIONS:8-29` | source-verified | Exposed | Pass |
| `get_machinery_status` exposes it separately from `skid_loader` | `tools/registry/machinery.ts:702-716` (`equipmentCatalog` maps every catalog row by `equipmentId`) and `:717-829` (state machines) | source-verified | Observable | Pass — `skid_loader_forks` and `skid_loader` are distinct `equipmentId` rows |
| Registered exactly once, provider-visible | `tools/registry.ts#TOOL_REGISTRY:401-450`, `#providerVisibleTools:541-543`, name uniqueness `:452-462` | source-verified | Exposed | Pass — no placeholder/shadow entry |
| Schema admits status read | `tools/input-schema-fallbacks.json#get_machinery_status` | source-verified | Exposed | Pass |

## Full trace

- **Public tool / schema:** `get_machinery_status` (`domain: machinery`, `action: status`, `phase: '*'`, generated closed schema from `input-schema-fallbacks.json`); `buy_machine` schema admits `equipmentId`/`equipment_id` (`fallbackArgKeysFor`, `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`).
- **Registration / availability:** one entry each in `TOOL_REGISTRY`; `availableToolsForState` (`tools/registry.ts:519-538`) applies no machinery-specific gate — reachable in M/A/E.
- **Handler / engine mutation:** catalog resolution is generic over `equipmentId`; no entity-specific branch exists outside `equipment.json`.
- **Scheduler/Night:** catalog bundle hashed by `catalog/loader.ts#hashCatalogBundle`; no special Night path for this row.
- **State / invariants / observation / settlement / NAV:** catalog row only; state machine minted on acquisition (stage 2); `scoring.ts#computeDetailedNav:546-548` sums per-machine resale.
- **Caller checks:** `validateToolArgs` (`runner/tool-validation.ts`) + `normalizeToolArgKeys` (`tools/registry-types.ts`) at `runner/dispatcher.ts#invokeTool`.

## Finding references

- SLF-007 (Low) — width is descriptive capacity metadata only.
