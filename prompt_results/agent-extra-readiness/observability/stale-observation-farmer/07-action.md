# Stage 7 - Action

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Refreshing is a real paid action: `orderImagery` charges the product cost, consumes owner hours and draws seeded estimates on the `imagery` stream (`lat.md/crops.md#Precision imagery and decision support`).
- Applying is a real state mutation: `applyImageryPrescription` refuses a stale order (`PRECONDITION_FAILED`) and a field with no management zones (`NO_MANAGEMENT_ZONES`, enabling `soil_test` in precision-grid mode), charges `PRESCRIPTION_COST_CENTS` (45,000) and writes bounded per-zone factors through `setVariableIrrigation` (at most `MAX_VRI_ZONES`).
- After acting, the order's remaining validity and the alert list update on the next read (imageryAlerts recomputes).

## What is broken or missing

- The refusal for a stale order does not name `order_imagery` as the enabling tool (only the pre-charge reason).
- A management-zone gap names `soil_test`, but the agent may not have cash; no alternative is offered.

## Fix

- Add `enablingTool` to each refusal (refresh for stale, `soil_test` or a manual zone map for missing zones) and quote remaining validity in the refusal.
