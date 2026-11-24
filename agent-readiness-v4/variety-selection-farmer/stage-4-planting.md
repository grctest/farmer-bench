# Stage 4 — Planting (v4)

**Fixed (V-05).** Settlement now resolves traits through `resolveVarietyTraits`, which checks catalog SKUs first and maps maturity/disease/yield fields onto the settlement inputs (`engine/crop-completion.ts:251-289`), called at `:519`. The v3 defect where catalog SKUs zeroed seed quality is closed. Work orders still carry `varietyId`, `varietyYieldFactor` and `varietyGddTarget` in `effectData` (`tools/registry-work-order-planting.ts:383-398`).

**Still open.** V-08: no per-acre seeding rate is published and under-seeded orders settle near-zero via `populationFactor` (`:303-304`). Source-verified, runtime not re-probed.
