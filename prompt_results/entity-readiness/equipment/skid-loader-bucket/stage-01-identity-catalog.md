# Stage 1 — Identity and catalog (`skid_loader_bucket`)

**Stage verdict: Functional (source-verified).**

## Full trace

| Gate | Evidence |
|---|---|
| Tool/action | `get_machinery_status` (order 43, domain `machinery`, action `status`, phase `*`) publishes the catalog table and owned machines (`src/farmbench/tools/registry/machinery.ts:694-860`). |
| Schema/registration/availability | Single registration in `machineryToolEntries`; `TOOL_REGISTRY` built once (`src/farmbench/tools/registry.ts:578`), provider visibility filters only `placeholder === true` (`:736-738`); status is phase `*` so available in every phase. |
| Handler | Status handler maps `context.catalog.equipment.machines` into `equipmentCatalog[]` and `state.machinery.machines` into `machines[]` (`:728-855`). |
| Engine mutation | None (read-only). |
| Scheduler/Night | Not applicable. |
| Persisted state/invariants | Machine ids unique (`src/farmbench/engine/state/invariants.ts:1084`), money fields bounded (`:1271-1279`). |
| Observation/alert | Per-machine condition, hours, service countdown, attachment/header ids and cold/fuel state in the same response (`:743-855`). |
| Ledger/NAV | None at this stage; `computeNav` later sums `machine.resaleValueCents` per machine (`src/farmbench/engine/scoring.ts:549-550`). |
| Exact source symbols | `src/farmbench/catalog/data/equipment.json:439-464`; `src/farmbench/catalog/equipment.ts:8-30,177-209,268-289`; `src/farmbench/tools/registry/machinery.ts:694-860`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Distinct T1 `construct` catalog machine with 0-day lead and published prices | source-verified | `equipment.json:439-464` — `id`, `tier: T1`, `capabilities: ["construct"]`, `lead_time_days: 0`, 150000/75000/4000, width 1.8. |
| `EQUIPMENT_OPERATIONS` lists `construct` | source-verified | `equipment.ts:28` (literal), validated by `assertOperationCoverage` at `:268-289`. |
| `parseEquipmentCatalog` loads it | source-verified | `equipment.ts:177-209` validates all rows and rejects duplicate ids; no loader-specific exclusion. |
| `get_machinery_status` exposes it separately from `skid_loader` | source-verified | Handler emits every catalog row and every owned machine; `machineId`/`equipmentId` are per machine. Abbreviated entry: prompt's 1.8 m / 150,000¢ / 75,000¢ / 4,000¢ values match the JSON exactly. |

**Findings:** none at this stage. **Regressions:** positive — a catalog containing `skid_loader_bucket` passes `parseEquipmentCatalog` and appears once in `equipmentCatalog`; negative — removing its `construct` capability leaves `construct` covered by `skid_loader`, so a catalog-wide test would still pass; add an id-specific assertion.
