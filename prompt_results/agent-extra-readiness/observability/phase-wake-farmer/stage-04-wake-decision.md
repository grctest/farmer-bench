# Stage 4 - Wake decision

## Contract

`shouldWakeEarlyForAlerts` must be consulted by the live sleep path, not just
published.

## What works (source-verified)

- `src/farmbench/engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts`
  (98-104) returns false for `interrupt: 'none'`, otherwise true when any alert
  is wake-worthy.
- Live callers: `src/farmbench/runner/phase-advance.ts#advanceSleepDays`
  checks before advancing (299-312) and after each completed day (338-355), and
  the `end_phase` sleep preview calls it (`tools/registry/clock.ts:66-78`).
- `parseSleepRequest` (53-70) returns null for `wake_in_days <= 1`, so
  single-phase advances never consult wake alerts (documented behavior).
- A wake returns `{reason:'critical_alert', alertIds}` with
  `simulatedDays` equal to the days already advanced
  (`phase-advance.ts:303-311,345-353`).
- Bankruptcy is checked before each day step and returns
  `{reason:'bankrupt'}` (`phase-advance.ts:317-326`).

## What is broken or missing

- **P-04 (Low):** the wake check only runs at the start and at each morning
  boundary. A critical alert arising during the skipped day is seen at the next
  morning, not as soon as it appears. Multi-day sleep is day-granular by design,
  but the doc does not state the delay.
- **P-01 (Medium):** the decision input is limited to zone/pen/withdrawal alerts
  (Stage 2).
- `guard > wakeInDays * MAX_END_DAY_TRANSITIONS` throws a plain `Error`
  (`phase-advance.ts:334-337`); in a provider run that would be classified as a
  harness error rather than a recoverable clock outcome. Intentional per the
  doc ("stuck clock"), noted only.

## Evidence

| Claim | Source |
| --- | --- |
| Wake predicate | `realism/zone-observation.ts:98-104` |
| Live callers | `phase-advance.ts:299-312,338-355`; `clock.ts:66-78` |
| Single-phase unchanged | `phase-controller.ts:53-70` |
| Bankruptcy wake | `phase-advance.ts:317-326` |

A seeded sleep shortening: **not re-probed**.
