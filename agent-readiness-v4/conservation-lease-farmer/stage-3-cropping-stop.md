# Stage 3 — Cropping stop (v4)

**Fixed since v3 (CL-02).** Enrolled acres can no longer be planted into a frozen, never-harvested stand. The shared planting choke at `src/farmbench/tools/registry-work-order-planting.ts:197-203` now refuses a field with `field.enterpriseUse !== undefined` and returns the `enterpriseUse` value in its rejection data, so no seed/machine time is bound. The agronomy tick skips such fields at `src/farmbench/engine/agronomy.ts:566,1200`, and animal enterprises at `src/farmbench/engine/animal-enterprises.ts:383`. The `enterpriseUse` seam is typed at `src/farmbench/engine/state/field-state.ts:172` and set on easement enrollment at `land-enterprises.ts:189-195`, cleared on termination (`:298-307`) and on the Night sweep (`:248-253`).

**Residual.** None for this stage. Source-verified, runtime not re-probed (the v3 probe's plant-field dead end was the basis; current code path verified by source).

**Fix.** None. A regression test pinning the work-order rejection would prevent regression.
