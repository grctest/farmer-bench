# Stage 2 — Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict:** Partially functional. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Tractor carries `transport_machine`; powers 150-hp implements | `catalog/data/equipment.json:49` (capabilities); implements requiring 150 hp: `planter_16row:119`, `chisel_plow_12ft:308`, `field_cultivator_15ft:335`, `subsoiler:362`, `potato_planter_4row:725`, `potato_harvester_2row:752` | `committed-artifact` + `source-verified` | Exposed | Pass |
| `checkMachineConfigure` enforces power ceiling when an implement is supplied | `engine/machinery.ts#checkMachineConfigure:463-524` (power check `:483-497`, capability check `:498-509`, `IMPLEMENT_INCOMPATIBLE`) | `source-verified` | Executed | Pass — 150 < 200 (`beet_defoliator_lifter`, `equipment.json:779`) refuses |
| Attach 0.5 h / header 1 h / 8 kph switch travel | `engine/machinery.ts#ATTACH_SWITCH_HOURS:431`, `#HEADER_SWITCH_HOURS:433`, `#SWITCH_TRAVEL_KMH:436`; computed `:514-520` | `source-verified` | Effective | Partial — hours reported, not consumed (`RC150-011`) |
| No 200-hp implement silently binds to a tractor that cannot power it | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68-220` (fleet union `:107-118`, per-machine check only spray/harvest `:122-140`, **no power check**); `tools/registry-work-order-activation.ts#resolveMachineBinding:753-884` (power gate only when caller supplies `attachmentId`, `:776-794,:852-869`) | `source-verified` | Reachable / Effective | **Fail** — bare 150-hp tractor binds a sugar-beet harvest needing a 200-hp lifter; `machines.some(harvestImplementCoversCrop)` at `:202-217` passes with no implement bound (`RC150-001`) |
| `configure_machine` records the chosen implement (catalog-derived, not a caller label) | `tools/registry/machinery-configure.ts#configureMachineToolEntry:19-425` (resolve `attachmentEquipmentId` `:66-88`, stamp `:315-334`) | `source-verified` | Effective | Pass |
| Implement drives a persisted crop/haul outcome rather than a notice | `engine/scheduler/index.ts:1623-1635` (`applyFieldOperationCompletion`), `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `workOrderFuelBurnL:machinery-system.ts:432-455` | `source-verified` | Effective | Pass for bounding; crop outcome depends on operation-specific completion (out of entity scope except as a tractor-dependent job) |
| 30 kph travel rating consumed by planners | `catalog/data/equipment.json:40` (`working_speed_kph: 30`); schema `catalog/equipment.ts:101`; no consumer found | `source-verified` | Effective | **Fail** (`RC150-003`) |

## Full end-to-end trace

- **Public tool / exact schema:** `configure_machine` (`action: configure`, phase `M/A/E`, closed schema admits `attachmentId`/`attachment_id`, `headerId`/`header_id`, `cropId`/`crop_id`, `operation`, `optionIds`/`options`, `ballastKg`/`ballast_kg`, `tyrePressureKpa`/`tyre_pressure_kpa`, `implementWeightKg`/`implement_weight_kg` — `input-schema-fallbacks.json#tools.configure_machine`); `activate_work_order` (activation schema admits `attachmentId`/`attachment_id`, `headerId`/`header_id`).
- **Registration / availability predicate:** `configureMachineToolEntry` included once at `tools/registry/machinery.ts:679` via `machineryToolEntries`; `activate_work_order` in `tools/registry-work-orders.ts`; no availability predicate for either.
- **Handler:** configure invoke `machinery-configure.ts:28-423`; activation binding `registry-work-order-activation.ts#resolveMachineBinding:753-884`, called at `:146`; scheduler gate call sites `scheduler/index.ts:703` and `:994`.
- **Engine mutation:** stamps `machine.attachmentId`, `machine.headerId`, `configure.*`; adds `switchKm` to a bound order's `totalDistanceKm`/`remainingDistanceKm` (`machinery-configure.ts:366-391`); optionally posts factory-option price to `equipment`/`cash` (`:340-358`).
- **Scheduler / Night caller:** `machineCapabilityVerdict` used by both `activate_work_order` and scheduler auto-dispatch (`scheduler/index.ts:691-709,994`); work orders drive `applyFieldOperationCompletion` (`scheduler/index.ts:1623+`) and machinery tick wear (`machinery-system.ts:159-260`).
- **Persisted state + invariants:** `machine.attachmentId/headerId/configure`, `order.totalDistanceKm/remainingDistanceKm`; `assertStateInvariants` requires bound orders to name a machine+operator (`invariants.ts:462-465`) and checks unique bound machines (`:842`).
- **Observation / alert:** `get_machinery_status` exposes `attachmentId`/`headerId` (`machinery.ts:289-290`); `IMPLEMENT_INCOMPATIBLE` rejection is specific and non-destructive (`machinery.ts:154-160`, `registry-work-order-activation.ts:863-869`).
- **Ledger / NAV settlement:** factory options post `equipment`/`cash` once (`machinery-configure.ts:340-358`); no crop outcome is priced by the configure tool itself; fuel/crop settlement occurs through the bound order path.
- **Callers / rollback / duplicates / units:** unknown implement/header/crop-scope mismatch returns `IMPLEMENT_INCOMPATIBLE` with unchanged state; duplicate bound orders guarded by `boundMachineIds`; switch hours are fractional (0.5/1) but only whole `switchKm` is persisted.

## Finding references

- `RC150-001` — over-tier / bare-tractor work-order binding bypasses power and per-machine capability gates (High).
- `RC150-003` — 30 kph catalog rating has no consumer (High).
- `RC150-011` — attach/header switch hours reported but not consumed (Medium).
