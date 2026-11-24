# Stage 1 — Orientation (v4)

**Question:** can the agent see tank levels, burn rates and demand before a fieldwork window stalls for fuel?

**Works now.** `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:143-211`) exposes per-machine tanks, and the refuel tool data now includes `fuelReserveL` and `litresAboveReserve` (`src/farmbench/tools/registry/machinery-logistics.ts:311-314,440-446`). The reserve constant is consumed in burn (`src/farmbench/engine/machinery-system.ts:247-252`).

**Still-open (F-05).** `buildObservation` has no fuel view: no yard diesel, no per-machine tank/capacity/winterDiesel, no `forecastBurnL` for queued work, no fuel-shock warning (`src/farmbench/engine/observe-views.ts`). The agent must join three read tools. Source-verified, runtime not re-probed.

**Fix.** Add a bounded `fuel` observation view with enabling-tool hints; see `findings-and-fixes.md#F-05`.
