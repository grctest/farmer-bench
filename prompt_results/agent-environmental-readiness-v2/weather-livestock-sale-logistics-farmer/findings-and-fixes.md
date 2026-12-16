# Findings and fixes - livestock sale logistics

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Herd-status pickup risk reads exact future weather instead of the forecast

- Evidence: `src/farmbench/tools/registry/foundation.ts` lines 326-355 resolve
  `weatherForStateRead(...)` for the pickup's *future* due day and derive the
  risk band from it - the deterministic truth, not `forecastWeather` with
  horizon error. The prompt's caveat records this.
- Impact: the agent gets oracle-quality pickup risk while every other weather
  read is noisy; it can optimize against truth it is supposed to estimate.
- Fix: use `forecastWeatherWithConfidence(seed, dueDay, horizon = dueDay - today,
  today)` when the horizon is <= 7 days (otherwise publish `unknown`), and show
  the p10/p50/p90 rain/heat used.

## Medium

### M1. No pre-emptive reschedule or cancel of a booked pickup

- Evidence: the only reschedule is the forced +3 days after a miss
  (`livestock.ts` lines ~700-730); the sale tool schedules at sale time and has
  no post-booking mutation.
- Fix: add reschedule/cancel actions with a standing or fee consequence, and surface the booked pickup in the observation with an enabling tool.

### M2. Risk band is qualitative and probability-free

- Evidence: `processorPickupRisk` returns only `low|medium|high`.
- Fix: publish the estimated miss probability from the same formula
  `processorPickupOutcome` uses (`min(1, 0.03 + welfare + 0.25*severity)`).

## Low

### L1. Forced-miss ceilings unpublished

- Evidence: 28 mm rain / 35 C in `processorPickupOutcome`.
- Fix: add them to the herd guide.

### L2. Fixed three-day reschedule

- Evidence: `rescheduledOrdinal = dueOrdinal + 3`.
- Fix: extend by the remaining severe-weather days.

## Checked and working

- `processorPickupOutcome` is deterministic, bounded and weather-driven.
- The Night settlement applies the penalty and reschedules with a notice.
- `sellLivestockProduct` is a real registered mutation behind the unified sale gate.
- Processor slot capacity and pickup scheduling are persisted and validated.
