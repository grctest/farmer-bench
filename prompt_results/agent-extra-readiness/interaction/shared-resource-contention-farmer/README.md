# Shared-resource contention - agent-readiness audit

Lens: contractor bookings across enterprises respect a shared weekly crew-day
pool and consistent cancellation penalties.
Persona: an AI agent on a fixed-seed (`--seed 1`) season books crew work for two
enterprises in the same week, repeats the booking until the pool binds, books a
later week, then cancels one booking per enterprise and compares the forfeit.

**Verdict: READY-WITH-GAPS.** Bookings are bounded by the physical pool and the
cancellation term is one uniform 25% of locked cost. The pool is per *service*,
not one farm-wide pool, and next-year bookings are validated against the current
year's seeded pool.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Pool, booked share and quote are in the contractor readout. |
| 2 | Pool baseline | [02-pool-baseline.md](02-pool-baseline.md) | Seeded per service, week and year. |
| 3 | Context feed | [03-context-feed.md](03-context-feed.md) | Bookings summed per week from scheduled items. |
| 4 | First booking | [04-first-booking.md](04-first-booking.md) | Reservation posted as a scheduled item. |
| 5 | Repeated bookings | [05-repeated-bookings.md](05-repeated-bookings.md) | Capped at physical free crew-days. |
| 6 | Cross-week booking | [06-cross-week-booking.md](06-cross-week-booking.md) | Weeks independent; year mismatch on future bookings. |
| 7 | Cancellation consistency | [07-cancellation-consistency.md](07-cancellation-consistency.md) | One 25% rule, caller value refused. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Settlement is Night-side; no paired artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
