# Stage 8 — Evidence and settlement

**Status: WORKS.** Fuel state changes decisions and cash on the live path.
*Evidence: runtime-probed + source-verified.*

Seed-1 probe evidence: reserve 5 L live; 10 L tank with 20 L burn → only 5 L drawn and
`dry:true`; `machineFuelBurnL(5,20)=100 L`; delivery quotes posted real cents. Source trace
shows `refuelTank` live callers at `machinery-logistics.ts:622,709`, `FUEL_TANK_RESERVE_L`
consumed in burn/gate/observation, `FUEL_EMPTY` gate with `refuel` enabling tool, and
diesel arriving as an inventory lot. *runtime-probed + source-verified.*

Fuel is not cosmetic: it gates work and posts cash. The previously reported "dead
reserve constant" and "duplicated inline refill" claims are **not present** in current
source — `refuelTank` is called, not duplicated, and the reserve is live.
