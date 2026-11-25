# Stage 4 — Booking dependency

The agent tries to settle without a booking and expects a rejection naming the enabling logistics tool. **Ready:** when enforcement is reached, `sell_spot` refuses an undelivered lot and the logistics tools require a covering same-day booking before freight is charged.

## What works

- `sell_spot` with enforcement on and a lot not at the elevator returns `DELIVERY_REQUIRED` with `enablingTool`-style text `haul_load/settle_elevator` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:224-245`), or schedules a haul via `scheduleHaulBooking` when asked (`:247-271`).
- `scheduleHaulBooking` (`src/farmbench/tools/registry/logistics.ts:330-401`) enforces `ELEVATOR_DAILY_BU_CAP` (`:355-368`) and binds a `haul_grain` work order (`:379-385`); `schedule_delivery` enforces the same cap (`:753-780`).
- `haul_load` refuses a load with no covering booking (`SLOT_REQUIRED`, `logistics.ts:581-599`), and `settle_elevator` refuses a lot not at the elevator (`NOT_AT_ELEVATOR`, `:841-850`). [[lat.md/tool-domains#Work-order tools]]

## What is broken or missing for an AI agent

- The dependency is only enforced on the *enforced* branch; a default no-haul run settles direct without any booking (stages 2, 6).
- The `haul_grain` work order bound by `scheduleHaulBooking`/`haul_load` is not auto-activated (`logistics.ts:697`), so even an enforced sale needs a separate `activate_work_order` before `settle_elevator` can see the lot.

## How to fix

1. Make the gate unconditional under a run mandate and keep the booking→haul→activate→settle chain explicit in result data.
2. Add a seeded test asserting that an enforced `sell_spot` with no booking returns `DELIVERY_REQUIRED` and posts zero cash.

## Evidence

Source-verified: `markets-tool-sell-spot.ts:224-271`; `logistics.ts:330-401,581-599,697,753-780,841-850`. Fixed-seed probe unavailable (F-08). [[lat.md/marketing-channels#Elevator and freight]]
