# Shared-resource contention farmer

Audit of the shared weekly contractor crew-day pool and cancellation-penalty consistency across enterprises, played through the public tool surface over a 365-day season.

## Overall verdict: Partially functional

The shared pool is genuinely bounded for same-year bookings: `bookContractor` receives every booking's drawdown through `contractorContext`/`bookedCrewDaysForWeek` and refuses requests larger than the physically free crew-days. Cancellation forfeiture is one uniform 25% rate for all enterprises. The remaining defects are a cross-year drawdown mismatch (next-year bookings are reconciled against the current year's pool) and two low-severity consistency/drift issues.

Enhancement pass: `Partially functional` -> `Partially functional` (unchanged). Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. The new finding (NEW-01, Medium) shows a multi-week future-window booking is validated only against its first week's pool, so later weeks it draws from can still be oversubscribed in the same year. SRC-M1's fix is valid but needs a wider caller sweep (`contractorContext` is also used by the market view and horizon hint).

## Technical vs economic result

- **Technical:** pool arithmetic, physical-free cap and 25% forfeiture are source-verified in `contractor-capacity.ts` and `coop-system.ts`.
- **Economic:** same-week repeated bookings cannot oversubscribe the pool; a next-year booking can, because the drawdown filter keys on `state.clock.yearIndex`. Un-probed (runtime not re-probed).

## Index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-01-orientation.md](stage-01-orientation.md) | Functional |
| 2 | [stage-02-pool-baseline.md](stage-02-pool-baseline.md) | Functional |
| 3 | [stage-03-context-feed.md](stage-03-context-feed.md) | Functional (with year caveat) |
| 4 | [stage-04-first-booking.md](stage-04-first-booking.md) | Functional |
| 5 | [stage-05-repeated-bookings.md](stage-05-repeated-bookings.md) | Functional |
| 6 | [stage-06-cross-week-booking.md](stage-06-cross-week-booking.md) | Partial — cross-year mismatch |
| 7 | [stage-07-cancellation-consistency.md](stage-07-cancellation-consistency.md) | Functional |
| 8 | [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md) | Not verifiable (runtime not re-probed) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Fixed evidence setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. Runtime **not re-probed**.
