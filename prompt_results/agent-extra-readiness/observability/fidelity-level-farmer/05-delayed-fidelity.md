# Stage 5 - Delayed fidelity

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Current-day notices are withheld: notices are kept only when
  `notice.yearIndex*365 + notice.day < currentAbsoluteDay`
  (observability.ts:213-220), i.e. strictly earlier than today.
- Current-day postings and events are emptied (`activity.postings: []`,
  `activity.events: []`, 221-225).
- Alerts are kept only when they have no expiry or already expired
  (`expiresAtTick === undefined || expiresAtTick <= observation.tick`,
  226-230).
- The notes say exactly what is deferred (231-238), matching `lat.md/providers.md#Fidelity and perturbation`.

## What is broken or missing

- "Delayed" is not a general one-day delay: `finance` (cash, debt, NAV),
  `cashFlow`, `workOrders`, `fields`, `herds`, `deadlines`, `readiness` and
  `opportunities` are still current. A future-dated deadline is not a leaked
  record (it is a due date), but current cash is current information. The
  stronger lens claim "never surface a record dated later than the current day"
  is not what the code enforces (it enforces earlier-than-today only for
  notices).
- An alert with no `expiresAtTick` is shown even if it was created this tick.
- The filter uses absolute day but ignores phase, so a notice from this morning
  is hidden in the evening (fine) while a posting from today is hidden even at
  night (also by emptying, not by date).
- No `delayedSections` metadata lists what stayed current.

## Fix

- Either rename the level to the documented narrow scope or extend deferral to all dated activity (including finance snapshots) and mark non-deferred sections explicitly.
