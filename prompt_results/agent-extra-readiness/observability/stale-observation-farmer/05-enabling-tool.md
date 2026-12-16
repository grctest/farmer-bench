# Stage 5 - Enabling tool

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Imagery alerts always set `enablingTool: 'order_imagery'` (imagery.ts:378), so a stale or expiring reading names the refresh tool, and it is registry-validated when merged into the observation.
- The prescription refusal (`PRECONDITION_FAILED`) is accompanied by the stale state, and the tool description names the order requirement.

## What is broken or missing

- The alert names only the refresh path; an agent holding a *fresh* reading that wants to act is not told `apply_imagery_prescription` (the apply tool) from the alert.
- The alert does not include the order id in `enablingTool` arguments or a `targetFieldId`, so acting requires another read.
- For an expired order, `order_imagery` is correct, but the old reading remains in state until pruned; an agent may apply it by id if the prescription gate is bypassed elsewhere. (The gate is in the apply handler, so this is defence in depth.)

## Fix

- Emit two hints (`refresh: order_imagery`, `apply: apply_imagery_prescription`) and include the order id/field id in the alert data.
