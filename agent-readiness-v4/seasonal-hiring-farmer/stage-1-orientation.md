# Stage 1 — Orientation (seasonal hiring, v4)

The market and roster are readable; the payroll deadline is not.

**Works.** `get_hire_market` (`src/farmbench/tools/registry/labor.ts:497-533`) returns a seeded weekly pool and now echoes `seasonPhase` plus `isPeak` (`:532-533`). `readiness.crew` in `buildObservation` (`src/farmbench/engine/observe.ts:768-788`) exposes skill, fatigue, morale, performance and certs.

**Still broken (SH-3/SH-6).** `upcomingObligationItems` (`src/farmbench/engine/finance/obligations-night.ts:63-75`) drops any item whose due ordinal is before the current day, so a wage bill past `payrollDueDay` disappears from `get_upcoming_obligations` and `Observation.cashFlow` even when `overdue=true`; the `payroll-now` fallback at `:77-103` only applies when no due stamp exists. `readiness.crew` has no `payAccruedCents`, `payrollOverdueDays` or ramp-remaining field. Source-verified, runtime not re-probed.
