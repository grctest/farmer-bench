# Stage 3 — Partner enterprise work

**Current state: works, but not capacity-accounted (IE-4).**

Feeding, care, health and `manage_herd_work trim` mutate real herd state and settle cleanly (`feed` returns `OK` with the hazard in `data` — IE-15 FIXED). `capacityResourcesForState` derives crew/machine slots, and work orders carry `domain`/`enterpriseId` with enterprise-fair `sortWorkOrders`.

**Still open (IE-4).** `createWorkOrder` has no callers in `animal-care.ts`, `registry-livestock.ts`, `herd-work.ts` or `species-husbandry.ts`, so livestock chores consume no capacity and round-robin arbitration applies only among crop orders. **Fix:** route main chores through `createWorkOrder` with `domain:'livestock'` or charge `choreHours` against the same capacity. Source-verified, runtime not re-probed.
