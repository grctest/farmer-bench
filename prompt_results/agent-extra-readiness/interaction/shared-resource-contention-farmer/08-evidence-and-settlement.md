# Stage 8 - Evidence and settlement over a 365-day season

## Design intent

A fixed-seed probe should show repeated bookings bounded by the pool and cancellation penalties consistent at settlement - or show the exclusivity is cosmetic.

## What the code does

- 365 days x 4 phases = 1,460 ticks (`src/farmbench/engine/clock.ts:99-127`).
- Bookings persist as scheduled items consumed by the work-order/co-op settlement paths (`src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/finance/obligations-night.ts:58`), with the locked cost debited at booking and the forfeiture posted on cancel/lapse (`coop-system.ts:582-640`).
- The pool is stateless and seeded; the agent drawdown is the persisted booking rows (`hire-contractor.ts:108-131`).

## What works

The accounting is real, not telemetry: a booking moves cash at booking time and a cancellation moves the forfeiture through `contractor_expense`/`cash`, and standing changes. The exclusivity is enforced by the same rows that are persisted.

## What is broken or missing

- No committed 365-day artifact or scripted scenario exercises two enterprises booking one service-week; no runtime probe was authorized, so the season claim is **not re-probed**.
- The year-scoping bug (F2) makes a cross-year oversubscription possible in principle; a season probe that books in December for January would expose it.
- The booking-row display (F1) can mislead an agent reconciling its bookings against the pool.

## How to fix

Add a fixed-seed scripted scenario that (a) books two enterprises into the same service/week, recording pool, booked, remaining and rate after each, (b) repeats until the pool is exhausted and asserts the next booking is refused with a valid `nextAvailableWeek`, (c) cancels one booking per enterprise and asserts the same 25% forfeiture, and (d) books a future-year window twice and asserts the second is refused. Store output under `prompt_results/`; never create a new golden without `scripts/check-golden-updates.ts`.

## Runtime status

Not re-probed. No 365-day run, dispatcher probe or model provider was executed.
