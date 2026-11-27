# Shared-resource contention farmer — readiness audit index

Scope: one narrow systems lens — **contractor bookings across enterprises respect a shared weekly crew-day pool and consistent cancellation penalties.**

## Evidence convention

All claims are **source-verified** with exact file/symbol and live-caller chains. **No runtime probe was run** (`bun` unavailable), so no `--seed 1` booking sequence is claimed.

## Stage documents

1. [Orientation](01-orientation.md) — pool, booked share, quote and tools in observation.
2. [Pool baseline](02-pool-baseline.md) — `contractorPoolCrewDays` derivation.
3. [Context feed](03-context-feed.md) — `contractorContext` drawdown accumulation.
4. [First booking](04-first-booking.md) — `bookContractor` reservation and settlement.
5. [Repeated bookings](05-repeated-bookings.md) — same-week bounds.
6. [Cross-week booking](06-cross-week-booking.md) — per-week independence.
7. [Cancellation consistency](07-cancellation-consistency.md) — one 25% rule for all enterprises.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.

## Verdict

**Core contention bound works.** `bookContractor` rejects bookings that exceed physically free crew-days, prior bookings are accumulated from `state.scheduled` into every quote, and cancellations use a single published 25% rate with a balanced forfeiture posting. Gaps: future-year bookings are invisible to the current-year drawdown query, the penalty constant is duplicated, and the unaffordable-cancellation standing hit is unreachable through the tool.

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 Medium (year-scoped drawdown), F2 Medium (unaffordable cancel skips standing hit), F3 Low (duplicated 25% constant).

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/machinery-labor.md#Contractor capacity`, `lat.md/scheduler.md#Capacity`, `lat.md/compliance-trade.md#Specialty contracts and identity preservation`.
