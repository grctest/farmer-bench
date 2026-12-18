# Stage 5 — Operation and capacity

**Verdict: Fully functional**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days · evidence class: **source-verified** unless noted.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Barn head capacity is a real constraint | `src/farmbench/engine/housing.ts#checkHousingCapacity` (668–685), `HOUSING_FULL` | source-verified | pass |
| Shed square footage is a real constraint on lay-up | `SHED_SQ_FT_PER_IMPLEMENT = 200` (`infrastructure-assets.ts` 149); `coveredShedForLayUp` (`machinery-logistics.ts` 1489–1513) | source-verified | pass |
| Lay-up is idempotent | `lay_up_machine` `ALREADY_LAID_UP` (1552–1561); Night `layUpProtectionActive` (2389–2399) | source-verified | pass |
| Work order binding an operator/contractor required and queues when busy | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified | pass |
| Lay-up removes a machine from field availability | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (laid-up refused); `resolveFleetBinding` in `tools/registry/machinery-configure.ts` | source-verified | pass |
| Draw-out restores availability without minting condition | `draw_machine_from_layup` (`machinery-logistics.ts` 1887–1930) clears stamps only | source-verified | pass |
| Occupied shed cannot be sold | `structures.ts#structureInUse` lines 124–133 (`PRECONDITION_FAILED`, `draw_machine_from_layup`) | source-verified | pass |

## Complete end-to-end trace

- **Public tool / action and schema.** `lay_up_machine` (explicit schema with `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`); `draw_machine_from_layup` (order 72.9, `machinery-logistics.ts` 1887–1892); `move_herd` and `create_work_order`/`activate_work_order` for the capacity and binding paths.
- **Registration and availability predicate.** Registered exactly once via `machineryToolEntries` (which includes `layUpToolEntry` at 2039 and `drawMachineFromLayupToolEntry` at 2041) and `housingToolEntries`/`schedulerToolEntries`; all admitted by `availableToolsForState` in `M/A/E`.
- **Handler.** `lay_up_machine` checks `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, and supports `dry_run: PREVIEW_ONLY` before any mutation. `draw_machine_from_layup` refuses a machine not laid up and clears only `laidUp`, year stamps and `layUpStructureId`.
- **Engine mutation.** `applyMachineLayUp` (Night) and the tool both stamp `laidUp: true`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = year+1`, `layUpDay` and post one 8,500c ledger pair. Field binding refuses laid-up units so the machine is genuinely removed from availability.
- **Scheduler / Night caller.** `createMachinerySystem` → `applyMachineLayUp` and `applyMachineOdometer` run unconditionally on every phase in every ruleset (`machinery-system.ts` 671); `runScheduler` binds only serviceable, non-laid-up machines (`scheduler/capacity.ts` 231, 424).
- **Persisted state and invariants.** `assertStructureReferences` (`invariants.ts` 797–807) rejects a sold shed still referenced by a laid-up machine; `assertWorkOrders` (903+) checks machine bindings; `assertHousingInvariants` bounds occupancy.
- **Observation / alert.** `MACHINE_LAID_UP`, `NO_COVERED_SHED`, `SPRAYER_BOOM_DRAINED` notices; `observation.infrastructure` exposes `layUpStructureId` per machine (`observe-views.ts` 2816).
- **Ledger / NAV settlement.** 8,500c `repairs`/`cash` posting once per lay-up; draw-out posts nothing and cannot mint condition or resale.
- **Evidence class.** **source-verified**.

## Notes

Shed capacity is enforced as `occupied * 200 < shed.capacity` (3,000 sq_ft → 15 implement slots). The tool path and the Night path both require an intact shed (`structureProvidesService`, condition > 20). `idempotency` is provided by the `ALREADY_LAID_UP` code and the year stamps rather than a dedicated once-key; because the stamp is persisted, a second call in the same tick is refused without a second charge.
