# Stage 3 — Yard tank (v4)

**Works now.** `YARD_TANK_CAPACITY_L = 2000` (`src/farmbench/engine/machinery.ts:739`) gates orders, and the reserve `FUEL_TANK_RESERVE_L = 5` (`:749`) is now live: burn treats the last 5 L as unreachable and pauses (`src/farmbench/engine/machinery-system.ts:247-252`), and refuel results expose `fuelReserveL`/`litresAboveReserve` (`machinery-logistics.ts:311-314,440-446`). `refuelTank` (F-11 fixed, `machinery.ts:259`) is used by both fill paths.

**Still-open (F-04 residual / F-06).** No named low-reserve alert is published in observation, and a dry-tank pause has no `refuel`-then-`activate_work_order` recovery hint (`observe-views.ts:1700-1738`). Source-verified, runtime not re-probed.

**Fix.** Add a low-reserve alert and a dry-fuel recovery branch; see `findings-and-fixes.md#F-04/#F-06`.
