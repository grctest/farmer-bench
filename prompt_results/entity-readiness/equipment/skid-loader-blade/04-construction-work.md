# Stage 4 — Construction work enabled

**Stage verdict: Partially functional (source-verified).** A construct work
order does change structure condition, idempotently, and non-construct jobs are
refused, but the condition gain is a flat 10 points unrelated to work volume
(Critical, EQ-C1) and the attachment-suitability/overload gate is unreachable
from the public work-order path (High, BLF-H1). No runtime probe was performed.

Seed `1`, ruleset `realism_v1`, opening scenario `buildStartingState`, horizon
365 days.

## Requirement

A `construct` work order bound to `skid_loader_blade` changes structure
condition (`CONSTRUCT_CONDITION_GAIN_PCT = 10`, idempotent on
`lastConstructWorkOrderId`); a non-construction job is refused.

## Evidence matrix

| Gate | Status | Class | Exact source |
|---|---|---|---|
| `construct` is a work-order operation | pass | source-verified | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` includes `'construct'`; `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`) dispatches it |
| Construct needs a target | pass | source-verified | `createOperationWorkOrder` returns `VALIDATION_ERROR` "construct requires a structureId or assetId" |
| Structure target validated | pass | source-verified | unknown `structureId` → `UNKNOWN_STRUCTURE`; unknown `assetId` → `UNKNOWN_ASSET` |
| Effect stores published gain | pass | source-verified | `constructEffect = { kind: 'construct_structure', structureId, conditionGain: CONSTRUCT_CONDITION_GAIN_PCT }`; a differing caller `conditionGain` is echoed in `ignoredArgs`; `CONSTRUCT_CONDITION_GAIN_PCT = 10` in `src/farmbench/engine/infrastructure-assets.ts` |
| Completion mutates condition | pass | source-verified | `src/farmbench/engine/scheduler/index.ts` → `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts`) → `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` |
| Idempotent on work-order id | pass | source-verified | `applyStructureConstruction` returns `applied: false` when `structure.lastConstructWorkOrderId === input.workOrderId` |
| One construct per structure per year | pass | source-verified | same function: `structure.constructYearIndex === clock.yearIndex` returns `applied: false` |
| Condition bounded to 100 | pass | source-verified | `condition = min(100, condition + gain)`; basis re-derived from `fullResaleValueCents` |
| Resale recomputed | pass | source-verified | `resaleValueCents = max(old, round(basis × condition / 100))`; `stormDamagePct` cleared at 100; `constructReady = machineId !== null` |
| Non-construct job refused | pass | source-verified | `machineCapabilityVerdict` per-machine capability rule (`IMPLEMENT_INCOMPATIBLE`/`NO_CAPABLE_EQUIPMENT` with `enablingTool: 'configure_machine'`) — a loader/blade can only run `construct` |
| Attachment-scoped construct gate | pass (only when named) | source-verified | `machineCapabilityVerdict` enforces `effectData.requiredAttachmentId` and `effectData.attachmentKind` (`IMPLEMENT_INCOMPATIBLE`) |
| Loader suitability / overload gate at activation | **fail (unreachable)** | source-verified | the branch requires `constructEffect.subTask !== undefined`; `createOperationWorkOrder` never reads `subTask` or `actualLoadT`, so the gate is dead on the public path (BLF-H1) |
| Bare loader can grade without the blade | **fail** | source-verified | `skid_loader` itself has `capabilities: ['construct']` and all four `suitableConstructTasks`; without `requiredAttachmentId` nothing requires the blade |
| Gain priced by work volume | **fail** | source-verified | `applyStructureConstruction` ignores acres/hours; a 1-acre job grants the full 10 points (EQ-C1) |

## End-to-end trace

- **Exposed** — `start_work_order` (order 10, `scheduler`), `activate_work_order`
  (order 12), `get_work_orders` (observe). `start_work_order` schema carries
  `operation`, `structureId`, `requiredAttachmentId`, `attachmentKind`, `acres`.
- **Reachable** — requires a field id (or defaults to the first trafficable
  field), a known structure, an owned construct-capable machine, an operator
  (`construct: 'machine_operator'`), and trafficable ground; a `trafficOverride`
  flag prices forced work.
- **Executed** — the scheduler advances the order with
  `order.acres / order.areaRateAcH` hours; on completion
  `applyStructureConstruction` writes condition and resale once.
- **Effective** — NAV reads `structureNavBasisCents(structure)` from
  `resaleValueCents` (`src/farmbench/engine/scoring.ts`). For the opening
  structures, +10 points is roughly +285,714¢ (machine shed at 70%) to
  +357,143¢ (barn at 70%) per structure per year.
- **Observable** — `get_work_orders` shows the construct order and its
  `effectData`; `get_machinery_status` shows blade condition/hours; observation
  shows structure condition via `infrastructure.structures`.
- **Settled and durable** — no cash posts on completion; the structure record,
  `lastConstructWorkOrderId`, `constructYearIndex`, `lastConstructMachineId`
  and `constructReady` are persisted state and survive ticks.
- **Repeatable** — within a crop year the same structure is skipped; on the next
  crop year (condition < 100) another construct is allowed.
- **Economics** — a 1-acre construct job on the blade rate (~2.49 ac/h) is
  ~0.40 h ≈ 2 L fuel, costing ~240–270¢ of fuel, for a 10-point structure gain
  worth ~285,000–357,000¢. That is the Critical EQ-C1 exploit.

## Notes

- `construct_infrastructure` (non-structure assets) is a separate path: the
  scheduler completion is a no-op and `manage_infrastructure` applies
  `applyInfrastructureConstruction` after the order completes. The same annual
  guard exists there.
- No runtime probe was performed.
