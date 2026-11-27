# Booking fee share — bloom-spray pollination farmer

## Verdict

**Guarded.** With no delivered colonies, only the documented 25% booking share is payable; the fee factor from bloom/forage cannot inflate it.

## Design intent (lat.md)

- `lat.md/livestock.md#Pollination booking-fee fallback` (`:57-63`) pins `[[src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE]]` at `0.25` and describes `settlementKind: 'booking'` for an undelivered contract.
- `lat.md/invariants.md#Livestock and community` (`:27-29`) says a settled contract must equal `feeCentsPerHive × colonies × share` for bookings, derived from the persisted kind.

## Source verification (source-verified + runtime-probed constant)

- `src/farmbench/engine/apiary-booking-fee.ts:2` — `export const POLLINATION_BOOKING_FEE_SHARE = 0.25`, with a `@lat` backlink to `livestock#Apiary#Pollination booking-fee fallback`.
- **Runtime-probed (pure constant, no model provider):** importing the module returned `0.25`.
- `src/farmbench/engine/bees.ts:1525-1535` — `settlementKind = fulfilledColonies > 0 ? 'delivery' : 'booking'`; the booking branch is `Math.round(contract.feeCentsPerHive * contract.colonyIds.length * POLLINATION_BOOKING_FEE_SHARE)` and deliberately does not use `feeFactor`.
- `src/farmbench/engine/bees.ts:1536-1540` — rejects an unsafe-integer payable with `RangeError`.
- `src/farmbench/engine/state/invariants-livestock.ts:575` — re-derives `settlementCents` from the persisted kind and fee factor, so the 25% cannot drift between settlement and validation.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** a contract for 10 hives at 10,000c/hive with zero deliveries settles at `10 × 10,000 × 0.25 = 25,000c` regardless of bloom spray, forage or coordination flags. Delivering even one colony switches to the factor-based delivery branch.
- **Rejection codes:** `RangeError` for an unsafe settlement amount (defensive), no tool-level rejection for claiming a booking.
- **Score effect:** the booking cash is a real posting but bounded at a quarter of the contracted value; the agent cannot obtain the full premium without delivering colonies.

## Gap

No functional gap. The 25% payment is intended compensation for holding the contract slots (`lat.md/livestock.md:63`), not a leak.

## Fix direction (prose only)

None required. Optional: echo `bookingShare` and the formula inputs in the settlement `data` so an agent can verify why the fee is partial.
