# Stage 1 — Identity, catalog and discovery

**Stage verdict: Fully functional.** Evidence classes: **committed-artifact** (catalog literals) + **source-verified** (loader, registry, schema). No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | one `machineryToolEntries` family, no duplicate/shadow registration; `TOOL_REGISTRY` asserts uniqueness |
| Reachable | PASS | `buy_machine`/`lease_machine`/`get_machinery_status` are phase `M/A/E` or `*`, agent-admitted |
| Executed | PASS | loader validates and registry wraps handlers; `invokeTool` routes to real handler |
| Effective | PASS | catalog literals reach `equipmentCatalog` observation and acquisition |
| Observable and recoverable | PASS | `get_machinery_status` publishes all catalog rows; `UNKNOWN_EQUIPMENT`/`CATALOG_UNAVAILABLE` codes |
| Settled and durable | PASS | purchase posts once; `assertStateInvariants` runs post-invoke |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool/action + schema:** `get_machinery_status` (`domain: machinery`, `action: status`, `phase: *`) returns `equipmentCatalog` with `equipmentId`, `name`, `kind`, `tier`, `leadTimeDays`, prices, `cropScope`, `powerRequirementHp`, `workingWidthM`, `acresPerHour`, `capabilities`; `buy_machine`/`lease_machine` accept `equipmentId` (schema via `fallbackInputSchema`/`withRequiredArgs`, `recommendationId` admitted per COMMON-06). Symbols: `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`.
- **Registration/availability:** `machineryToolEntries` → `tools/registry.ts#orderedTools` → `TOOL_REGISTRY` (uniqueness asserted at construction, `TOOL_BY_NAME`) → `providerVisibleTools()` (`isAgentAdmitted`) → `exportToolSchemas()`; `availableToolsForState` applies phase + `available`/`prerequisite`.
- **Handler/engine mutation:** `loadEquipmentCatalog()`/`parseEquipmentCatalog()` validate the row; `buyMachine` adds one asset; exact literals come from `catalog/data/equipment.json#potato_harvester_2row`.
- **Scheduler/Night:** `applyDeliveryNotices` emits `MACHINE_DELIVERED` on the 35-day availability ordinal; `machineDelivered` gates binding.
- **Persisted state/invariants:** one machine record keyed by issued `machineId`; `assertStateInvariants` in `runner/dispatcher.ts#invokeToolCore`.
- **Observation/alert:** `get_machinery_status` publishes the row and lead time; `UNKNOWN_EQUIPMENT` / `CATALOG_UNAVAILABLE`.
- **Ledger/NAV settlement:** catalog price triplet consumed as `purchase=6,800,000`, `used=3,570,000`, `lease=153,000/month`; NAV via `scoreFarmRun` machinery fold.
- **Exact symbols:** `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS` (exposes `harvest`), `#MachineSchema`; `catalog/data/equipment.json#potato_harvester_2row`; `tools/registry/machinery.ts#machineryToolEntries`.

## Entity-specific checks

- Catalog row: `specialist` / `T2` / `mount: tractor` / `required_power_hp: 150` / `working_width_m: 1.8` / `acres_per_hour: 2` / sole capability `["harvest"]` / `crop_scope: ["potato"]` / `lead_time_days: 35` / prices `6800000 / 3570000 / 153000`. All **committed-artifact**.
- Exactly one row for the ID; `parseEquipmentCatalog` throws on duplicate machine IDs; no alias collapses it into `combine_class7` or `beet_defoliator_lifter` (distinct IDs and crop scopes).
- `EQUIPMENT_OPERATIONS` includes `harvest`; `assertOperationCoverage` confirms a machine chain exists for every operation.
- Absent from `starting_fleet` (agent must acquire); compatible `row_crop_tractor_150` (150 hp) is in the opening fleet.

## Findings

No stage-specific finding. Cross-cutting catalog-driven lead concern is tracked as [PH-LIFT-WINDOW-GUARD](findings-and-fixes.md) at stage 2.

Back to the [index](README.md).
