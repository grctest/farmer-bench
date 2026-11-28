# Stage 3 — Burn

**Status: WORKS.** Burn draws the physical tank on the live machinery tick.
*Evidence: source-verified + runtime-probed.*

`src/farmbench/engine/machinery.ts#machineFuelBurnL` (1280-1304) computes litres from
hours/rate/uplifts; live caller `machinery-system.ts:352` feeds
`fuelBurnAgainstReserve(machine.fuelTankL, burnL)` at 364, and the resulting
`fuelDraw.tankAfterL` is written back at 409-411. `lat.md/machinery-labor.md#Fuel and
logistics` names `machineFuelBurnL`. (committed-artifact + source-verified.)
Seed-1 probe: `machineFuelBurnL(5, 20, 0, 0) = 100 L`; combined with a 10 L tank the
reserve-aware draw applied 5 L and reported `dry:true`. *runtime-probed.*

Burn is a real state mutation, not a display number.
