# Stage 5 — Harvest (v4)

**Works.** `harvestFishPond` requires a harvest work order and yields quantity from pond biomass, deriving a grade from health (`src/farmbench/engine/animal-enterprises.ts:191-198,523-576`) and minting unique lot ids (F6 FIXED). Grade now bakes a multiplier into the lot's `valueCents` (`:557-559,584-585`).

**Still-open (N5).** The work order is pro-forma: `createFishHarvestWorkOrder` (`:228`) records an order and `harvestFishPond` flips it complete with no machine, operator, crew, capacity or wage posting (light probe confirmed no ledger re-probe). The `NO_CREW` check only fires when a `labour` seam exists, so pond-only farms bypass it. Three rejection paths name `enablingTool:'start_fish_harvest_work_order'` (`:534,545`), which light probe confirmed is **not** registered. Source-verified, runtime not re-probed.

**Fix.** Register the enabling tool (or repoint the hints) and require an activated order with bound resources and posted labor.
