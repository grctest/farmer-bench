# Stage 3 — Work orders

## Intent

A crop action must be exposed, bound to capacity, advanced by the scheduler and settled exactly once into field, inventory, water and ledger state. Design references: `lat.md/scheduler#Work orders`, `lat.md/scheduler#Coverage and zones`, `lat.md/scheduler#Capacity`, `lat.md/scheduler#Scheduling loop`, and `lat.md/tool-domains#Work-order tools`.

## Registration and lifecycle trace

`WORK_ORDER_OPERATIONS` includes `till`, `plant`, `fertilize`, `spray`, `weed`, `terminate_cover`, `irrigate_run`, `harvest`, `haul` and supporting operations (`src/farmbench/engine/scheduler/work-orders.ts:16`). Public creation tools are registered in `src/farmbench/tools/registry/field-work.ts:85`; scheduling controls are in `src/farmbench/tools/registry/scheduler.ts:161`.

The standard path is:

1. `plant_field` / `spray_field` / `fertilise_field` / `apply_lime` / `irrigate_field` / `harvest_field` creates an effect-bearing order.
2. `maybeActivateCropWorkOrder` binds machine/operator or queues (`src/farmbench/tools/registry-work-orders.ts:1447`).
3. `runScheduler` revalidates trafficability, operator, machine and capacity, advances coverage and completes the order (`src/farmbench/engine/scheduler/index.ts:343`).
4. The scheduler posts fuel/wear and calls operation completion handlers (`src/farmbench/engine/scheduler/index.ts:1489`, `:1559`, `:1610`).
5. `assertStateInvariants` validates the resulting state.

## What works

**Runtime-probed, standard seed 1.** Fertilizer, plant, spray, irrigation and harvest orders all reached `complete`; plant created a crop stand and harvest created a graded inventory lot. Irrigation no longer triggered the historical half-date water invariant. The year advanced exactly 1,460 ticks.

**Runtime-probed, `realism_v1`.** A one-zone plant order completed and the zone stand developed. Coverage progress and zone completion therefore execute, although the resulting stand is not observable through the normal reads.

**Source-verified.** `isOrderCoverageComplete` supports legacy percentage and acres-exact zone coverage (`src/farmbench/engine/scheduler/work-orders.ts:980`). `createWorkOrder` freezes geometry and starts at `proposed` (`:373`). `start_work_order` rejects effectless `plant`, `harvest`, `spray` and `irrigate_run` requests instead of creating no-op orders (`src/farmbench/tools/registry-work-orders.ts:235`). Night carry-over calls `autoResumePlan` and applies state-changing resume/cancel decisions (`src/farmbench/engine/scheduler/index.ts:1419`).

## Critical failure: haul is settled twice

### V5-01 — Critical — NEW — completed haul crashes on its second settlement

`applyFieldOperationCompletion` handles `haul_grain` at `src/farmbench/engine/crop-operations.ts:1007`. The scheduler then also sends every effect-bearing completed order to `applyCropWorkOrderCompletion` (`src/farmbench/engine/scheduler/index.ts:1610`), which handles the same `haul_grain` effect again at `src/farmbench/engine/crop-completion.ts:1399`.

The first application moves the source lot into elevator storage. The second application cannot find the source quantity and throws. `failCropSettlement` then calls `failWorkOrder` on an already `complete` order (`src/farmbench/engine/scheduler/index.ts:99`), but `complete` has no allowed transitions (`src/farmbench/engine/scheduler/work-orders.ts:367`), producing the final `TypeError`.

**Runtime-probed.** `schedule_delivery` → `haul_load` → `activate_work_order` → `advance_one_day` produced:

```text
TypeError: invalid work order transition: complete -> failed
```

**Fix.** Choose one owner for haul completion. Preferred: retain `applyFieldOperationCompletion` as the sole owner and remove the `haul_grain` branch from `applyCropWorkOrderCompletion`; alternatively skip crop completion for effect kinds already owned by field completion. Also make `failCropSettlement` preserve the original exception as a typed harness/domain failure instead of attempting an illegal terminal transition. Add an end-to-end haul test asserting one received lot, one handling fee and no exception.

## Other work-order defects

### V5-14 — automatic binding can select a chisel plow as the planter

With no `machine_id` or `operator`, `maybeActivateCropWorkOrder` calls `bindRunnableCropWorkOrder` (`registry-work-orders.ts:1468`). That helper iterates every serviceable machine (`src/farmbench/tools/registry-work-order-zones.ts:324`). Activation only requires that the fleet contain a capable machine for non-spray/non-harvest operations (`src/farmbench/tools/registry-work-order-activation.ts:561`), so a fleet-owned planter elsewhere permits binding a chisel plow to `plant`.

**Runtime-probed.** A no-argument `plant_field` call activated with `machineId:"chisel_plow_12ft"`. This contradicts the tool description, which says an unbound order stays `proposed`.

**Fix.** Resolve operation-compatible attachments before auto-binding. Require the bound power unit to carry the correct implement, or bind the actual self-propelled machine. If no compatible binding exists, queue with an explicit `missing_implement` reason rather than selecting an arbitrary tractor/implement. Update the description to match the chosen proposal/queue contract.

### V5-13 — advertised argument aliases are absent from provider schemas

Runtime schema inspection found:

- `fertilise_field.growth_stage_at_application`: **absent**, although the description advertises it; `growth_stage` and `growthStage` are present.
- `harvest_field.header_id`: **absent**, although the handler accepts it; `headerId` is present.
- `schedule_delivery.destination`: **absent**, although the handler accepts it; `dest` is present.

A dispatcher call using the documented fertilizer spelling returned `VALIDATION_ERROR: must NOT have additional properties`.

**Fix.** Generate per-tool schemas from the actual accepted aliases, or add the missing aliases to `TOOL_ARG_KEYS_BY_NAME` and handler normalization. Add schema/handler parity tests for every advertised argument. See `src/farmbench/tools/input-schema-fallbacks.ts:346` and `:471`.

## Proposed orders and cancellation

The old charged-but-unrun planting proposal is fixed for normal crop tools: they bind or queue before seed is charged. `haul_load` is the exception; it creates a plain `proposed` order and charges freight immediately. Cancellation does not refund that freight. Details are in Stage 6 and V5-09.

## Verdict

**Core crop work orders are functional; haul work orders are not.** Auto-binding and schema parity also need correction before a correct agent can rely on the advertised contract.
