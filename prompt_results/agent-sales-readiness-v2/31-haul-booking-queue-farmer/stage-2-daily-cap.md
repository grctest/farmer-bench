# Stage 2 — Daily cap

Design intent: `marketing-channels#Elevator and freight` documents a 5,000-bushel daily receiving slot that overbooking must reject.

**Status: enforced, but through per-buyer bands at booking time. (source-verified)**

`ELEVATOR_DAILY_BU_CAP = 5000` (`src/farmbench/tools/registry/logistics.ts:103`) is the documented default. The operative limit is `receivingCapacityBu(catalog, dest)` (`:128-137`), reading per-buyer `capacity_bu_per_day` from `catalog/data/grain-handling/receiving.json`, falling back to 5,000 only when no band exists. `schedule_delivery` checks `already + npcBooked + bushels > capacityBu` (`:1234-1267`) and returns `SLOT_FULL` with `nextAvailableDay`; `scheduleHaulBooking` applies the same check at `:644` and returns `SLOT_FULL` with `farmBookedBu`, `npcBookedBu` and `capacityBu`. An overbook day is rejected.

`haul_load` does not re-check the cap; it requires a same-day booking covering the bushels and returns `SLOT_REQUIRED` (`:960-978`), then consumes that booking after work-order creation (`:1033-1055`).

**Finding (low, source-verified):** the prompt's "`ELEVATOR_DAILY_BU_CAP` enforced by both `schedule_delivery` and `haul_load`" is only half true — the constant is a fallback and `haul_load` enforces the cap transitively through a prior booking. Fix: re-check `receivingCapacityBu` at load time against the booking's destination/day, or document the transitive guarantee in the tool description.

Live chain: `receivingCapacityBu` (`:128`) → `schedule_delivery` (`:1234`) / `scheduleHaulBooking` (`:644`) → `sell_spot` (`markets-tool-sell-spot.ts:305`); `haul_load` gate (`:960`).
