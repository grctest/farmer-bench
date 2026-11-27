# 5. Activation gate — slot before spend

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/tools/registry-work-orders.ts:2066-2126` — `maybeActivateCropWorkOrder` calls `activateOperationWorkOrder` with `capacityResourcesForState(...)`.
- `src/farmbench/tools/registry-work-order-activation.ts:1000-1041` — busy machine/operator checks before binding; `1043-1149` — reserve/activate with catch.
- `planting.ts:1250-1267` — seed consumed only after `isBoundWorkOrder`.

## What works

- Activation binds a machine/operator before seed leaves inventory.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

