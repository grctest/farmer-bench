# Stage 3 — Destination ranking

`rankHaulDestinations` is not dead code: it has four live production callers and genuinely changes the destination `haul_load` selects when `dest` is omitted or `'best'`. The suspected advisory-only seam is therefore only partly real. The genuine break is that ranking emits catalog buyer ids (`spot_elevator`, `coop_contract`) while the booking tool defaults to `'elevator'`, so a `best`-ranked haul after a default booking is rejected with `SLOT_REQUIRED` (probe-confirmed). [[lat.md/marketing-channels#Elevator and freight]]

## What works

- `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:92-167`) builds `ElevatorBuyerTerms` from `state.market` price, catalog `markets.channels`, `grainHandling` drying/shrink gates, `haulDistanceKm` (`:79-81`) and `bookedDeliveryBu` queue depth (`:154-159`), then calls `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:435-511`), which sorts by `netRevenueCents`, then `queueWaitHours`, then id.
- Live caller chain: `haul_load` (`:333`) for `dest` omitted/`'best'`; `settle_elevator` (`:604`) for buyer premium; `sell_spot` (`src/farmbench/tools/registry/markets.ts:243-253`); `manage_storage` overflow (`src/farmbench/tools/registry/storage.ts:38,745`); plus tests (`tests/unit/engine/markets-slot-depth.test.ts:448-495`). Not a dead helper.
- `elevatorBuyerAlternatives` recomputes freight per buyer with `PROVISIONAL_FREIGHT_CENTS_PER_KM` (185¢/km) and includes basis/premium from catalog `price_premium_pct` (`logistics.ts:141-150`; `elevator.ts:469-481`). It really can reorder buyers: a probe showed `spot_elevator` (net 2,280,020¢) ahead of `coop_contract` (net 2,268,920¢) for 5,000 bu of corn.
- `haul_load` uses the winner: `const dest = requestedDest.length>0 && requestedDest!=='best' ? requestedDest : (ranked[0]?.buyerId ?? 'elevator')` (`:341-344`), and echoes `rankedDestinations` in result data (`:464-470`).

## What is broken or missing for an AI agent

- **Id mismatch breaks binding (F-02).** `rankHaulDestinations` returns `buyerId:'spot_elevator'`; `schedule_delivery` defaults to `'elevator'` (`:487`); `bookedDeliveryBu` keys on exact id (`:176-184`). Probe: after booking `elevator` for 5,000 bu, `haul_load {dest:'best'}` chose `spot_elevator` and returned `SLOT_REQUIRED` with `booked:0`. Ranking changes the destination but breaks the booking it just consumed — the agent must know to book the catalog id explicitly.
- **Queue depth fed into ranking is self-referential.** `queuedBu` for each buyer is `bookedDeliveryBu(state, channel.id, today, year)` (`:154-159`) — the farm's own bookings, not a real buyer backlog — so `queueWaitHours`/`deferredBu` in the ranking cannot reveal independent congestion (Stage 4).
- **Doc-named helpers that are not the live path (F-07).** `selectElevatorBuyer` (`elevator.ts:514-528`) has no production caller (only `public/` re-export and `tests/unit/engine/physical-delivery-hauling.test.ts:12,133-164`); `elevatorSettlementCents` (`:246-256`) is likewise only tests/public, yet `[[lat.md/marketing-channels#Elevator and freight]]` presents both as the settlement path. The live path is `rankHaulDestinations → elevatorBuyerAlternatives → settledLotPriceCents → sellSpotLot`.
- No pre-booking ranking read exists for the agent (Stage 1); ranking only appears in result data of mutating tools.

## How to fix

- Unify the id space: have `schedule_delivery`, `scheduleHaulBooking` and `rankHaulDestinations` resolve to one canonical receiving key, or make `haul_load` map a ranked `buyerId` to the booked label before checking `bookedDeliveryBu`, and return a clear `BOOKING_DEST_MISMATCH` code when they disagree.
- Add a `get_haul_quotes` read tool (or an `elevatorSlots` observation slice) that calls `rankHaulDestinations` with the exact ids the agent must book, so ranking is visible before the booking.
- Either wire `selectElevatorBuyer` into `haul_load` in place of `ranked[0]`, or correct `[[lat.md/marketing-channels#Elevator and freight]]` to name `elevatorBuyerAlternatives`/`settledLotPriceCents` as the live path and mark the legacy helpers as published lookups.

## Evidence

- Source: `logistics.ts:79-81,92-167,170-185,226-239,333-344,341-344,464-470,487,604`; `elevator.ts:435-528`; `markets.ts:243-253`; `storage.ts:38,745`; `tests/unit/engine/markets-slot-depth.test.ts:448-495`; `tests/unit/engine/physical-delivery-hauling.test.ts:12,133-164`.
- Fixed-seed probe (`--seed 1`, this run): direct `rankHaulDestinations` → 2 corn offers as above; `haul_load {dest:'best'}` after a default `schedule_delivery` booking → `SLOT_REQUIRED {dest:'spot_elevator', bushels:5000, booked:0}`; `haul_load {dest:'elevator'}` → `OK`. Probe ran successfully (EIO caveat F-12). No live model provider used.
