# Stage 6 — Machinery

Intended behavior: the agent buys/leases machines and automation, hires contractors, keeps fleet capacity and fuel flowing, and services/repairs kit so the added acres can actually be worked. Design intent: `lat.md/machinery-labor.md#Machinery wear`, `#Fuel and logistics`, `#Acquisition and auctions`, `#Contractor capacity`, and `lat.md/scheduler.md#Capacity`, `#Capital automation`.

## What works now

- **Added machines add real capacity (`LE-02` FIXED):** `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:55`) derives machine slots from the delivered, serviceable fleet; seed-1 `get_action_capacity` reports `machines: 10`, and v2 verified slots rising 10→12 after two acquisitions. Buying/leasing kit genuinely raises binding field-work capacity now.
- **Machine NAV exploit closed (`LE-20` FIXED):** each machine has a stable `fullConditionValueCents` basis (`src/farmbench/engine/machinery.ts#fullConditionValueCents:125`) used by resale and repair quotes, so low-condition repairs no longer mint NAV.
- **Buy/lease/fuel/repair and automation post real mutations:** `buy_machine`, `lease_machine` (now stores `leased: true` plus expiry), `refuel`, `repair_machine` and `buy_automation` all mutate state and ledger; `buy_automation` posts capital to a NAV-bearing `automationAssets` bucket (score now shows it). `lat.md/scheduler.md#Capital automation`.
- **A `get_contractor_market` tool now exists** (final remediation pass), exposing contractor week quotes and capacity.

## What is broken / missing now

- **LE-11 (High, still-open): contractor spray/plant is notice-only and future bookings never settle.** In `src/farmbench/tools/registry/machinery.ts`, immediate `hire_contractor` for spray sets only `effectNote = 'spray_applied'` (`:1195`) and plant/drill leave notes (`:1227`) while cash leaves — no pest-pressure or stand effect. A future booking is scheduled with `kind: 'contractor_booking'` (`:1062-1072`) and appears in the payable wall (`src/farmbench/engine/finance/obligations-night.ts:46-50,104-113`), but there is **no Night settlement handler** for that kind (only `lease_payment` has `machineryLeaseNight`, `:332`). `applyContractorBookings` (`src/farmbench/engine/contractor-capacity.ts:366`) is called only from the quote helper `contractorAdjustedRemainingPct` (`:327-340`), not from booking settlement. The agent can book and be shown a payable, but the work never happens and the charge never posts.
- **LE-15 (Medium, partial): machinery dead helpers and lifecycle drift remain.** `equipment-acquisition.ts` acquisition helpers and `refuelTank` have no production callers; `orderYardFuel` checks the undiscounted price but posts the discounted cost; `openRepairJob` hardcodes flags so part lead times never bite (`src/farmbench/engine/shop.ts`); leased machines carry `fullConditionValueCents: 0`/`resaleValueCents: 0`, so a leased machine has no value basis. These are survivable but value-distorting for a capital-intensive expansion.
- Crew capacity on seed 1 is `crew: 1` (owner only); scaling field work past one hand still requires `hire_worker`, which is reachable and additive.

## Exact fixes

- **LE-11:** implement real spray/plant/drill field effects in `hire_contractor` (`src/farmbench/tools/registry/machinery.ts:1195,1227`) through the existing crop-operation/completion seams; add a Night handler in `src/farmbench/engine/finance/obligations-night.ts` that charges `contractor_booking` items on their due day and applies the booked field work; call `applyContractorBookings` when a booking is created so the pool is durably consumed; reconcile the conflicting cancellation-rate constants (0.15 vs 0.25). Verify: a booked spray reduces pest pressure on the target field and is charged at the window.
- **LE-15:** give leased machines a real value basis, wire or delete the dead acquisition helpers, apply the bulk discount consistently in `orderYardFuel`, and use real lead-time knobs in `openRepairJob`. Verify: a leased machine carries a NAV basis and a repair observes part lead time.

Evidence: seed-1 `get_action_capacity` probe; current-tree call-site audit of `contractor-capacity.ts`, `obligations-night.ts`, `machinery.ts`, `shop.ts` and `equipment-acquisition.ts`.
