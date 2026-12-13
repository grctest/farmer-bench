# Stage 3 - Destination ranking

**Question:** does `rankHaulDestinations` have a live caller and actually change the chosen buyer?

**Answer:** yes, with caveats. It is called by four live paths and it selects the buyer on the `sell_spot` haul path and in the matrix; on `haul_load` the existing booking usually decides first.

## What works (source-verified)

- `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:443-537`) builds `ElevatorBuyerTerms` from the catalog channels, engine buyer terms, per-buyer receiving capacity, distances and the unified queue, then ranks with `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:619-700`).
- Live callers: `get_elevator_matrix` (`logistics.ts:842`), `haul_load` (`:1044`), `settle_elevator` (`:1567`), `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:311`) and storage overflow (`src/farmbench/tools/registry/storage.ts:1969`).
- It changes the chosen buyer where the choice is open: `sell_spot` sets `deliveryDest = ranked[0]?.buyerId ?? ...` before booking (`markets-tool-sell-spot.ts:319-324`), the matrix defaults `chosen = requestedOffer ?? ranked[0]` (`logistics.ts:865-867`), and `settle_elevator` uses the matching offer for premium/basis (`:1567-1583`).
- Premiums, basis, moisture discount, distance, drying and queue all enter the ranking from engine state, never caller marks (`logistics.ts:463-536`).

## What is broken or missing for an agent

- **The ranking can name a buyer the booking gate rejects (G31-01).** The channel filter uses `remainingReceivingBu` (`logistics.ts:481-489`), which ignores NPC occupancy, while `schedule_delivery` subtracts it (`:1354-1357`). A top-ranked destination can therefore return `SLOT_FULL` on booking.
- **On `haul_load` the ranking is mostly a fallback.** The destination is `bookedBuyerId ?? ranked[0]`, and a booking is mandatory (`logistics.ts:1051-1077`), so the buyer was already fixed by `schedule_delivery` (which does not rank). The ranked list is returned as data and used for the premium at settlement, but it does not change this haul's buyer.
- **Ranking is bypassable by an explicit `dest`** (`rankingBypassed`, `logistics.ts:1041-1043`, `:1075-1077`; matrix `:865-866`). That is a documented option, but the result does not warn that the chosen buyer is not the best net offer beyond the `rankingBypassed` flag.
- **The rank uses the ungraded market price.** `rankHaulDestinations` takes `marketPrice` (`:460-461`) and never the lot grade, so a `sample` lot is ranked as if it were sound, while settlement prices the grade (and can fail reconciliation, F30-02 in the sibling audit).

## How to fix

- Use one capacity readout in the filter and the booking gate.
- Have `schedule_delivery` accept an optional `ranked: true` (or rank by default when no destination is named) so the ranking can actually choose the booked buyer.
- Pass the lot grade into the ranking or state that it is a pre-grade freight/queue ranking.

## Evidence

- Source symbols: `rankHaulDestinations`, `elevatorBuyerAlternatives`, `remainingReceivingBu`.
- Live-caller chain: `sell_spot` (`markets-tool-sell-spot.ts:311`) -> `deliveryDest` (`:319-324`) -> `scheduleHaulBooking` (`:361`); `get_elevator_matrix` (`logistics.ts:842`) -> `chosen` (`:865-867`).
- No dispatcher probe was run.
