# Shared-resource contention — readiness audit index

Scope: **contractor bookings across enterprises respect a shared weekly crew-day pool and consistent cancellation penalties**, through public tools in a fixed-seed `--seed 1` season.

## Evidence convention (re-audit 2026-11-28)

- **[source-verified]** — direct read of current `src/`, live-caller chain named.
- **[runtime-probed]** — Node 26 `--experimental-strip-types` helper probe at seed 1; commands + outputs in stage docs.
- **[committed-artifact]** — not needed; no recent commit closed a finding in this folder.
- No full 365-day dispatcher run (`bun` unavailable); no booking transcript claimed.

## Stage documents

1. [Orientation](01-orientation.md) — shared pool, booked share, quote and booking tools.
2. [Pool baseline](02-pool-baseline.md) — `contractorPoolCrewDays` authority.
3. [Context feed](03-context-feed.md) — `contractorContext` → `bookContractor` drawdown.
4. [First booking](04-first-booking.md) — reservation and crew-day deduction.
5. [Repeated bookings](05-repeated-bookings.md) — same-week bounds.
6. [Cross-week booking](06-cross-week-booking.md) — per-week independence and future-year visibility.
7. [Cancellation consistency](07-cancellation-consistency.md) — uniform penalty.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.
9. [Findings and fixes](findings-and-fixes.md) — severity-ranked.

## Verdict

**The shared pool is genuinely bounded and the 25% penalty is uniform in the engine.** Seed-1 probe: week-5 combine_harvest pool 23 crew-days and a 1,000-day request refused with `CONTRACTOR_UNAVAILABLE`. Three gaps remain: `bookedCrewDaysForWeek` filters by the *current* year so a booking made now for a future year is invisible to that year's quote, the cancel tool's early `INSUFFICIENT_FUNDS` return makes the documented standing-only forfeiture unreachable, and the cancellation rate constant is duplicated across two modules.

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/machinery-labor.md#Contractor capacity`, `lat.md/scheduler.md#Capacity`, `lat.md/compliance-trade.md#Specialty contracts and identity preservation`.
