# Stage 1 — Identity and catalog

Question: is `skid_loader_forks` a distinct T1 `construct` catalog machine with a
0-day lead, listed under `EQUIPMENT_OPERATIONS`, and exposed separately from
`skid_loader` by `get_machinery_status`?

## Verdict gate

**Fully functional** (source-verified catalog identity). No runtime probe.

## Evidence matrix

| Gate | Fact | Source symbol | Evidence |
|---|---|---|---|
| Exposed — catalog row | `id: skid_loader_forks`, `name: Skid loader pallet forks`, `kind: loader`, `tier: T1`, `mount: self_propelled`, `working_width_m: 1.2`, `purchase_price_cents: 165000`, `used_price_cents: 82500`, `lease_cents_per_month: 4400`, `capabilities: ["construct"]`, `ratedLoadT: 1.0`, `suitableConstructTasks: ["lift","carry"]`, `lead_time_days: 0`, `fuel_capacity_l: null`, `fuel_l_per_hour: null` | `src/farmbench/catalog/data/equipment.json` | source-verified |
| Exposed — schema | `MachineSchema` admits the row: `kind: loader`, `mount: self_propelled`, nullable simplify, `ratedLoadT`, `suitableConstructTasks`, `lead_time_days`, `fuel_capacity_l` | `src/farmbench/catalog/equipment.ts#MachineSchema` | source-verified |
| Exposed — loader | `parseEquipmentCatalog` validates rows, rejects duplicate ids and unknown starting-fleet references, checks implement/operation coverage | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| Operation coverage | `construct` is in `EQUIPMENT_OPERATIONS`; `assertOperationCoverage` requires at least one direct or implement chain | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#assertOperationCoverage` | source-verified |
| Registration | `get_machinery_status` is a single registry entry, domain `machinery`, action `status`, phase `*`, admitted by `isAgentAdmitted` (no placeholder, no `available`/`prerequisite`) | `src/farmbench/tools/registry/machinery.ts` (`name: 'get_machinery_status'`), `src/farmbench/tools/registry.ts#providerVisibleTools`, `#availableToolsForState` | source-verified |
| Distinctness from loader | Rows are different equipment ids (`skid_loader` vs `skid_loader_forks`); no shared id/alias. `skid_loader` has its own row (30,000,000¢ new, 70 L tank, 5 L/h, ratedLoadT 1.5, all four sub-tasks). | `equipment.json` lines ~412–520 | source-verified |
| Observation | `get_machinery_status` returns `equipmentCatalog` rows (`equipmentId`, `name`, `kind`, `tier`, `leadTimeDays`, prices, width, capabilities) and `machines[]` keyed by `machineId` with `equipmentId`; a bought forks appears as its own machine row | `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status` handler) | source-verified |
| Persisted state | Own `MachineState` record (`machineId`, `equipmentId`, `condition`, `engineHours`, `resaleValueCents`, `fullConditionValueCents`, `attachmentId`, etc.) | `src/farmbench/engine/state/land-state.ts` (`MachineState`) | source-verified |
| Invariants | Machine id uniqueness sweep includes `state.machinery.machines.map((m) => m.machineId)` | `src/farmbench/engine/state/invariants.ts#UNIQUE_ID_COLLECTIONS` | source-verified |
| Persistence across tick | Machine records live in `state.machinery.machines` and are carried through every tick/phase | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | source-verified |

## Complete trace

- **Public tool**: `get_machinery_status` (`action: status`, `phase: '*'`).
- **Registration**: `machineryToolEntries` in
  `src/farmbench/tools/registry/machinery.ts`; exported through
  `exportToolSchemas` from `TOOL_REGISTRY`; `availableToolsForState` admits it
  in every phase because `isToolAvailableInPhase('*')` is true and no
  `available`/`prerequisite` predicate is declared.
- **Handler**: reads `state.machinery.machines` and the catalog from
  `context.catalog.equipment.machines`, emitting both the catalog row and the
  live machine rows.
- **Engine mutation**: none (read-only).
- **Scheduler/Night caller**: none (read-only).
- **Observation / alert**: `get_machinery_status` output; `buildObservation`
  projects `infrastructure.machines` from the same machine list (see stage 7).
- **Ledger / NAV**: no posting; each machine contributes to the `machinery` NAV
  bucket (see stage 8).
- **Evidence class**: source-verified.

## Notes / risks

- The catalog field `suitableConstructTasks` is validated only as a non-empty
  string array and is not the authority the construct gate reads (see
  findings `F-SLF-07`).
- `skid_loader_forks` has `kind: 'loader'` and `mount: 'self_propelled'`; its
  acquisition stamps a 70 L tank via `loaderFuelStamp` although the catalog
  row publishes `fuel_capacity_l: null` (see `F-SLF-04`).
