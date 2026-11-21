# Stage 4 — Tillage interaction

**Do tillage-system fuel, erosion, residue and compaction multipliers actually change field structure and settlement?**

## Intended behavior

`lat.md/crops.md#Crops and soil#Tillage strategy and field plans` says whole-field tillage strategy is additive to per-pass physics: `TILLAGE_POLICIES` publishes per-system fuel, erosion, residue and compaction multipliers; `tillagePolicyFor` reads `field.tillageSystem`; `applyFieldOperationCompletion` applies residue retention on `till` passes, scales fuel/wear by policy, and settles residue and compaction per tick even without a pass. `lat.md/land-water.md` and the persona expect restrained systems to relieve compaction and keep structure.

## What works now

- `set_tillage_system` is callable and persisted: probe set `F-001` to `no_till`, then to `strip_till`; the tool returns `{ fieldId, system }` (`src/farmbench/tools/registry/field-work.ts:1156`). `TILLAGE_POLICIES` (`src/farmbench/engine/tillage-policy.ts:23-60`) publishes the five systems with `fuelMultiplier`, `erosionMultiplier`, `residueRetention`, `compactionFactor`; `tillagePolicyFor` (`:68`) defaults legacy conventional.
- Policy settlement is real per-tick mutation: `tillagePolicySettlement` (`:92-116`) decays residue and eases compaction when `field.tillageSystem` is set; the agronomy tick applies it to `residueKgHa`/`compaction` (`src/farmbench/engine/agronomy.ts:459,741-767`) and multiplies erosion by `tillagePolicyFor(field).erosionMultiplier` (`:717-724`).
- No-till is enforced: `createOperationWorkOrder` refuses `till` on a `no_till` field with `TILLAGE_SYSTEM_CONFLICT` (`src/farmbench/tools/registry-work-orders.ts:184-190`); probe confirmed the refusal and that switching to `strip_till` allowed the order.
- Till work orders reach real completion: probe activated `WO-001` (`operation: till`, machine `chisel_plow_12ft`, operator `W-owner`) and it advanced to `complete`/100% with `lastTillageDay` stamped; `applyFieldOperationCompletion` handles the till branch (`src/farmbench/engine/crop-operations.ts:979-1064`), scaling residue by `policy.residueRetention` and cutting the seedbank and phosphorus stratification.

## What is broken / missing now

- **The compaction half of tillage is inert (see CT-01).** The till branch computes `relieved = wetBase * 0.7 * policy.compactionFactor` and `compacted = relieved + uplift` (`src/farmbench/engine/crop-operations.ts:987-993`), but `wetBase` uses `field.compaction ?? 0` (zero on a fresh field) and `uplift` is zero because the completed order's `machineId` was nulled. Probe after `configure_machine { implementWeightKg: 8000, tyrePressureKpa: 180 }` + completed till: `field.compaction` remained undefined. The policy multiplier therefore has nothing to multiply.
- **Wet-pass smearing never triggers.** `field.soil.saturation > 0.85` at `src/farmbench/engine/crop-operations.ts:988-990` and `src/farmbench/engine/crop-completion.ts:638-640` reads the texture constant (0.415–0.51), so the `+0.15` wet penalty is unreachable.
- **Controlled-traffic lane is unreachable.** `compactionUplift` halves uplift when `trafficLaneId` is set (`src/farmbench/engine/soil-grading.ts:111-114`), but no tool or schema exposes `trafficLaneId` (grep across `src/farmbench/tools` finds none), so the guardian cannot buy the controlled-traffic benefit. (CT-01)
- **Fuel scaling is not observable from the public read surface.** `get_field_budget` prices caller-supplied assumptions only, and `get_field_status` does not expose the active policy's multipliers; the agent cannot compare `strip_till` vs `no_till` fuel/erosion economics before choosing.

## Exact fixes

1. Preserve binding physics for settlement: stop nulling `machineId`/`operatorId` in `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder:1053-1064`, or stamp `implementWeightKg`/`tyrePressureKpa`/`trafficLaneId` onto `effectData` at activation time so `machinePhysicsForOrder` still sees them after completion.
2. Replace static `saturation` with live water-filled pore space in both completion paths (`crop-operations.ts:983-990`, `crop-completion.ts:610-640`) so wet passes actually smear.
3. Expose `trafficLaneId` through `configure_machine` and `start_work_order` schemas and `TOOL_ARG_KEYS_BY_NAME`, then document controlled traffic in `lat.md/crops.md#Tillage strategy and field plans`.
4. Add `tillagePolicy: { label, fuelMultiplier, erosionMultiplier, residueRetention, compactionFactor }` to `get_field_status` and `get_field_budget` so the tradeoff is legible before the pass.

## Status

CT-01 NEW (Critical, shared with stage 5); tillage policy itself is wired and verified FIXED from earlier passes.
