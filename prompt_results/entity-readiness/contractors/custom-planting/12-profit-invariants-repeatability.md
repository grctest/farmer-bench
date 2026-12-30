# Stage 12 — Profit, invariants and repeatability

Evidence class for this stage: **source-verified** only, plus **not verifiable** for any runtime/economic claim (no fixed-seed dispatcher probe was authorised).

## Verdict

**Not verifiable at runtime.** The source loop is internally coherent and the invariant/NAV/ledger wiring exists, but a fixed-seed 365-day run was not executed. The economic result is not established.

## Source-verified reconciliation chain

| Link | Source reality | Basis |
|---|---|---|
| Quote | `contractorWeekQuote` (pool × booked share → remaining pct → rate) | source-verified |
| Booking | `hire_contractor` appends `contractor_booking` with locked cost; no cash | source-verified |
| Penalty or honour | Night: bound `plant_crop` order → settle (charge + 2 standing); missing → defer ×3 then 25% forfeit + −3; missed window → forfeit | source-verified |
| Locked cost | `lockedCostCents = round(ratePerAcre × acres)`; charged exactly `item.amountCents` | source-verified |
| Seed | `plant_field` gate + bind-time consumption, idempotency via `inputMarketSeedConsumption.workOrderIds` | source-verified |
| Stand | `applyPlantCompletion` writes stand only from the bound order; Night never synthesizes a contractor stand | source-verified |
| NAV | `computeNav` (cash/inventory/growing crops) + `outstandingObligationsCents` for unsettled bookings; `scoreFarmRun` over holding/forced bases | source-verified |

## Invariants and persistence

- `assertStateInvariants` → `assertScheduledItems` validates contractor bookings: positive safe-integer amount/quantity, known service id, existing field, year/field/id uniqueness (`invariants-extra.ts:806-849`). `runTick` runs summary invariants every tick and the full hub per cadence (`tick.ts:83-125`).
- `contractorCapacityPct` bounded 0..100 (`invariants-advanced-systems.ts:237-242`).
- Pool reseeding is deterministic by `(seed, service, week, yearIndex)` (`contractorPoolCrewDays` `contractor-capacity.ts:162-183`) — repeat runs produce the same pool; year boundaries produce a new seeded draw.
- Standing and quote history persist in `state.reputation` and are re-read on rebooking.

## Guard paths (all source-verified)

| Guard | Behaviour |
|---|---|
| Peak starvation | `CONTRACTOR_UNAVAILABLE` with next bookable week |
| No seed | `INSUFFICIENT_INVENTORY` + `order_input`; scheduler `SEED_INVENTORY_SHORTFALL` |
| Cold soil | warning; `COLD_SEEDBED_ZERO_YIELD` at zero germination quality |
| 0% capacity | structured `CONTRACTOR_UNAVAILABLE` (orthogonal `contractorRate` RangeError is unreachable from tools) |
| Wrong phase | `PHASE_NOT_ALLOWED` |
| Immediate-use rejection | `ENABLING_TOOL_REQUIRED` → `plant_field` |
| Cancellation | 25% forfeit, −3 standing, one settlement |
| External labour off | tool hidden + `EXTERNAL_LABOR_DISABLED` |
| Reuse of a booking | `BOOKING_ALREADY_USED` |
| Wrong field / closed window | `UNKNOWN_BOOKING` / `BOOKING_WINDOW_CLOSED` |
| Plant with no owned machine | `NO_CAPABLE_EQUIPMENT` (this is the F-01 blocker, not a safe success path) |

## What still blocks repeatability

1. **F-01** breaks the core loop for the persona. The only way `settleDueContractorBookings` honours a `plant` booking is a bound `plant_crop` order, and that order can only be bound with an owned planter and operator. A custom-planting bench that assumes "I don't own a planter" will always forfeit.
2. **F-02** means a camelCase booking id silently fails to bind on zoned fields (the default opening), producing a forfeit.
3. Without a fixed-seed run, neither the 25% forfeit timing nor the terminal NAV of the planting cycle is empirically confirmed.

## Required validation before claiming runtime success

- Fixed-seed (`contractors-custom-planting` test seed), standard ruleset, default opening: book a `plant` window, call `plant_field` with the booking id, confirm bind, stand creation, single `contractor_expense` posting, +2 standing, and NAV effect.
- Repeat with no planter in the starting fleet to exercise the F-01 fix.
- Repeat a second cycle to prove pool reseeding and standing persistence.
