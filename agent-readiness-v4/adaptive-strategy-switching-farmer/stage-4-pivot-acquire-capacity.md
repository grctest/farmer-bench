# Stage 4 — Pivot B: acquire capacity

**Current state: works.** Land/lease, crew and machine acquisitions mutate capacity and materialize farmable assets.

`buy_land` and `create_lease` produce a plantable field (`src/farmbench/tools/registry/leases.ts` materialization block); `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts`) derives crew/machine slots from live state, so `get_action_capacity` reflects newly hired/bought resources. Machine ids are guarded by a while-loop with `DUPLICATE_MACHINE` (`src/farmbench/tools/registry/machinery.ts`), and field ids use max+1. `DRY_RUN_DOMAINS` covers ten domains, giving cost previews before committing.

**Residual (S8):** `buy_machine` needs `equipmentId` (a wrong key yields `UNKNOWN_EQUIPMENT`); round budgets remain 5/4/4/0 (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`) with reads consuming rounds, so a multi-capacity pivot can exhaust a phase. **Fix:** publish required args and batch reads. Source-verified, runtime not re-probed.
