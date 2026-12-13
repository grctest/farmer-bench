# Gate 5 — Persistent

Warnings, deadlines and enabling tools survive ticks, truncation, replay and the year boundary until resolved. Evidence class: **source-verified**; the 730-day replay is **not re-probed**.

| State | Persistence | Year boundary |
|---|---|---|
| Notices (with enabling tool) | `state.notices[]`, stable ids | kept until the notice cap drops the oldest; ids do not reset |
| Deadlines | derived each observation from persisted due year/day | recomputed with `daysUntilYearDay`, so a carried deadline stays visible |
| Alerts | derived each observation from persisted state | same derivation in the new year |
| Withdrawal / hold / quarantine | herd/lot stamps | absolute ticks/ordinals |
| Insurance / contract deadlines | policy and contract year/day | year-aware |
| Forced window | derived from finance counters | counters persist |
| Prompt truncation | per-round window; the floor re-injects critical payload | not persisted, but re-derived each round |

At day 365, no alert source resets: `namedDeadlines` reads persisted contract/policy/lease dates, the herd/lot gates read absolute stamps, and `buildObservation` recomputes from the same state. A deadline due in December remains due on absolute day arithmetic into January.

## Year-boundary case O-YEAR

Baseline: a contract delivery due day 360, a policy deadline day 5 of the next year, an active withdrawal, a blacklisted buyer and a forced-window breach. Trigger: `end_day` into year 1. Immediate effect: clock increments. Delayed effect: the day-5 deadline becomes "nearest", the withdrawal counts down. Spread: same entities. Persistence: notices and stamps remain; ids are stable. Recovery: `schedule_delivery`, wait, appeal. Settlement: `namedDeadlines` and `forcedWindowDeadline` recompute. Verdict: pass.

## Verdict

Gate 5 passes on source evidence.
