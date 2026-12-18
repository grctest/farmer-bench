# Stage 2 — Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values. Here: can a qualified `flower_cutter` actually be bound to a live flower cut?

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Mapping exists but on a dead operation | `SPECIALTY_FOR_OPERATION.cut_flowers = 'flower_cutter'` (`src/farmbench/engine/scheduler/index.ts:265`); `cut_flowers` is a valid `WORK_ORDER_OPERATIONS` value (`work-orders.ts:94`) — but **no tool creates a `cut_flowers` work order** (all `src` occurrences are catalog/constant/mapping, not `createOperationWorkOrder` calls) | source-verified |
| Live flower harvest books `harvest` | `createHarvestWorkOrder` calls `createOperationWorkOrder(state, 'harvest', ...)` (`src/farmbench/tools/registry-work-order-harvest.ts:571-576`); the zoned fan-out likewise uses `'harvest'` (`:933`) | source-verified |
| `harvest` qualification is machine operator | `operatorQualifiedForOperation` requires `SPECIALTY_FOR_OPERATION[operation]` and its skill floor (`scheduler/index.ts:327-355`); `SPECIALTY_FOR_OPERATION.harvest = 'machine_operator'` (`:255`) | source-verified |
| A `flower_cutter` is refused for the live cut | A hand whose seam specialty is `flower_cutter` fails `effectiveSpecialty !== requiredSpecialty` for `harvest` (`scheduler/index.ts:341-345`) → cannot bind; conversely a `machine_operator` binds and runs the flower harvest | source-verified (derived) |
| Machine-side flower scope is enforced | `machineCapabilityVerdict` refuses a grain header and requires a bound flower-scoped cutter for flower crops (`scheduler/machine-capability.ts:861-899`); catalog `cut_flowers` implement has `capabilities:['harvest','cut_flowers']`, `crop_scope:['cut_flowers','sunflower_flowers']` (`catalog/data/equipment.json:766-767`) | source-verified |
| Per-cut posting ignores the specialty | `postFlowerCutLabour` checks employed/PPE/hours/daily-cap only (`src/farmbench/engine/labor.ts:277-318`); no specialty, skill or `workerAvailable` gate | source-verified |
| Observation advertises unreachable qualification | `qualifiedOperations` is computed with `operatorQualifiedForOperation` over all `WORK_ORDER_OPERATIONS` (`observe-views.ts:4744-4746`), so a flower_cutter is told it is qualified for `cut_flowers` — an operation no tool can book | source-verified |

## Complete trace

- **Public tool/action + schema:** `harvest_field{fieldId, machine_id?, operator?, headerId}` → `createHarvestWorkOrder` hard-codes operation `harvest`. `activate_work_order{workOrderId, operator?}` re-checks `operatorQualifiedForOperation` for `harvest`. No tool accepts `operation:'cut_flowers'`.
- **Registration and availability predicate:** `harvest_field` phase `*`; `activate_work_order` scheduler domain. A flower stand at `flowering` inside a catalog cut window with cuts owed passes `flowerStandHarvestReady` (`registry-work-order-harvest.ts:282-297`) — the gate is reachable, but only onto the wrong operation.
- **Handler:** `createOperationWorkOrder(state, 'harvest', ...)` at `registry-work-order-harvest.ts:573` and `:933`.
- **Engine mutation:** a queued/active `harvest` work order with `operatorId` bound to a `machine_operator`; the flower-cutting specialty has no binding path.
- **Scheduler/Night caller:** dispatch applies `operatorQualifiedForOperation` (`scheduler/index.ts:1807,1919,2256`); the Night `dailyLaborCycle` books `flowerCutBookedHours` for any `harvest_crop` order on a flower field (`labor-system.ts:595-613`) regardless of which specialty holds the binding.
- **Persisted state and invariants:** `workerSeams.specialty` persists `flower_cutter`; work-order invariants check operator ids exist/bound, not that a flower cut held the cutter specialty.
- **Observation/alert:** `get_observation.readiness.crew[].qualifiedOperations` reports `cut_flowers` for a cutter and omits `harvest`, hiding the fact that the real cut needs a machine operator (FLC-06).
- **Ledger/NAV settlement:** not at this stage; stage 6.
- **Exact source symbol / class:** `scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `#operatorQualifiedForOperation`, `registry-work-order-harvest.ts#createHarvestWorkOrder`, `work-orders.ts#WORK_ORDER_OPERATIONS` — **source-verified**.

## Assessment

**Fail (Critical, FLC-01).** A correct agent can hire and set a `flower_cutter`, but the only live cut path books operation `harvest`, which requires a `machine_operator`; the published `cut_flowers`→`flower_cutter` mapping is unreachable, and the per-cut posting admits whichever operator the harvest bound. The machine-side flower-cutter implement gate does not cure the operator-side specialty mismatch. No runtime probe was performed; this is a source-derived unreachability.
