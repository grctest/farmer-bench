# Stage 2 — Daily cap

**Status: the 5,000-bushel default is enforced, but through per-buyer bands at booking time.**

`ELEVATOR_DAILY_BU_CAP = 5000` (`src/farmbench/tools/registry/logistics.ts:103`) is the documented default. The operative limit is `receivingCapacityBu(catalog, dest)` (`:128-137`), which reads per-buyer `capacity_bu_per_day` from `catalog/data/grain-handling/receiving.json` (`:112-118`) and falls back to the 5,000 constant only when no catalog band exists.

`schedule_delivery` checks `already + npcBooked + bushels > capacityBu` at `:1232-1265` and returns `SLOT_FULL` with `nextAvailableDay` (`:1236-1263`). `scheduleHaulBooking` — used internally by `sell_spot` with `scheduleHaul:true` (`tools/registry/markets-tool-sell-spot.ts:305-314`) — applies the same check at `:642-659` and returns `SLOT_FULL` with `farmBookedBu`, `npcBookedBu` and `capacityBu`.

`haul_load` does not itself re-check the cap; it requires a same-day booking covering the bushels and returns `SLOT_REQUIRED` otherwise (`:960-978`), then consumes that booking after work-order creation succeeds (`:1033-1055`).

**Finding (low, source-verified):** the prompt's claim "`ELEVATOR_DAILY_BU_CAP` enforced by both `schedule_delivery` and `haul_load`" is only half true. The constant is a fallback; `haul_load` enforces the cap transitively through a prior booking. An agent calling `sell_spot` without delivery enforcement can still sell grain without ever touching a slot (see prompt 32 F-01). Fix: have `haul_load` re-check `receivingCapacityBu` at load time (so a booking created on a prior day or for another destination cannot be reused), or document the transitive guarantee explicitly in the tool description at `:901-902`.

Live-caller chain: `receivingCapacityBu` (`:128`) → `schedule_delivery` (`:1234`) and `scheduleHaulBooking` (`:644`) → `sell_spot` (`markets-tool-sell-spot.ts:305`); `haul_load` booking gate (`:960`). Source-verified, not runtime-probed.
