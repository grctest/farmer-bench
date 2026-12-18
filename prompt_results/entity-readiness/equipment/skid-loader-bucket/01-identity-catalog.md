# Stage 1: Identity and catalog

**Stage verdict: Fully functional** — evidence class **source-verified** (catalog row also **committed-artifact**). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | One catalog entry; `construct` in `EQUIPMENT_OPERATIONS`; `get_machinery_status` publishes each machine row separately |
| Reachable | PASS | Catalog and machinery tools are phase `M/A/E` and not domain/placeholder gated |
| Executed | PASS | `parseEquipmentCatalog` validates the row and the operation graph at load |
| Effective | PASS | Distinct `equipmentId` drives acquisition, configure and status reads |
| Observable and recoverable | PASS | Status row carries `equipmentId`, condition, hours, attachment and service due |
| Settled and durable | PASS | Catalog bundle hash covers the row; loaded once into run state |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed |

## Complete trace

- **Public tool/action & schema:** `get_machinery_status` (`machinery` domain, order 43, phase `M/A/E`, generated fallback schema); `start_work_order` (`scheduler`, order 10). `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (status read at ~691–822).
- **Registration & availability predicate:** one `TOOL_REGISTRY` entry per name (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, uniqueness asserted by `#TOOL_BY_NAME` at 908–917), admitted by `#providerVisibleTools` (968) and `#availableToolsForState` (1054). No `placeholder`/`agentSafe` gate on machinery tools.
- **Handler:** catalog resolution via `context.catalog.equipment.machines.find` in the status handler; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`.
- **Engine mutation:** none at load; `parseEquipmentCatalog` is a pure read-and-validate operation.
- **Scheduler/Night caller:** none at identity stage; the catalog bundle is immutable at run creation.
- **Persisted state & invariants:** machine records carry `equipmentId`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` checks unique machine ids (1363) and work-order machine references (934–959).
- **Observation/alert:** `get_machinery_status` row fields (691–822); `src/farmbench/engine/observe-alerts.ts` machinery notices.
- **Ledger/NAV settlement:** `src/farmbench/engine/scoring.ts#computeNav` sums `machine.resaleValueCents` per machine (780–781); bucket is its own bucket member, never folded into `skid_loader`.
- **Exact source symbols:** `src/farmbench/catalog/data/equipment.json` (row 441–468), `src/farmbench/catalog/equipment.ts#MachineSchema`, `#parseEquipmentCatalog` (191), `#validateMachine` (227), `#EQUIPMENT_OPERATIONS` (8–30, `construct` at 28), `#assertOperationCoverage` (283).

## Entity-specific checks (prompt section 3, stage 1)

- `skid_loader_bucket` appears **once** in `src/farmbench/catalog/data/equipment.json` (441–468): `name: "Skid loader bucket"`, `kind: "loader"`, `tier: "T1"`, `mount: "self_propelled"`, `required_power_hp: null`, `working_width_m: 1.8`, `capabilities: ["construct"]`, `ratedLoadT: 0.8`, `suitableConstructTasks: ["dig","lift","carry"]`, `lead_time_days: 0`. **committed-artifact** + **source-verified**.
- `parseEquipmentCatalog` validates this row through `MachineSchema` (88–152) and checks duplicate ids (197–204) and operation coverage (221–223). `construct` is listed in `EQUIPMENT_OPERATIONS` (28). **source-verified**.
- `get_machinery_status` maps every owned machine independently (691–822), so an owned bucket is displayed with `equipmentId: "skid_loader_bucket"`, distinct from `skid_loader`. **source-verified**.
- No caller-forged catalog identity: acquisition resolves the equipment row from `context.catalog`, not from an argument; a caller `machineId` is echoed in `ignoredArgs` (905–915). **source-verified**.

## Findings

No stage-specific open finding. The prior pack's stage 1 verdict is unchanged. See [findings-and-fixes.md](findings-and-fixes.md) for pack-wide items.

Back to the [pack index](README.md).
