# 08 — Evidence and settlement

**Verdict: the mechanic is live and settles; over a fixed-seed season it does not keep a herd healthy, and the readiness blind spot is the cause.**

## What was run

`probes/probe-04-short-season-loop.seed1.ts` plays 10 simulated days on `seed = "1"` strictly through
the dispatcher (`get_observation`, `husbandry_task`, `end_phase`, `end_day`):

- every morning it reads `readiness.herdCare` and applies a hand-written oracle mapping
  `reason → CARE_TASKS id` (the mapping the engine does not publish — `06-action.md`);
- performs the named chore for every due reason;
- re-reads the observation to confirm `due` cleared;
- advances the clock (`end_phase` × 3 → reflection window → `end_day`).

The day boundary is worth recording: after `evening`, `end_phase` lands the run in the reflection
window while the clock already reads next-day morning; a fourth `end_phase` is `PHASE_NOT_ALLOWED`
until `end_day` clears it (manual check, same dispatcher).

## Observed settlement (seed 1, 10 days)

```
daysPlayed: 10
chore attempts: 16   OK: 15   failures: 1  (day 9, task "feed", PRECONDITION_FAILED)
cashCents: 10,000,000 → 9,846,168
H-001.healthPct: 100 → 19.92
```

| Day | due before | due after |
|---|---|---|
| 1 | `feed_reserve_empty`, `water_reserve_empty` | `[]` |
| 2 | `feed_reserve_empty` | `[]` |
| 3 | `water`, `feed_reserve_empty` (dueDay 2) | `[]` |
| 4 | `feed_reserve_empty`, `water_reserve_empty` | `[]` |
| 5 | `feed_reserve_empty` | `[]` |
| 6 | `water`, `feed_reserve_empty` (dueDay 5) | `[]` |
| 7 | `feed_reserve_empty` | `[]` |
| 8 | `water` (dueDay 7) | `[]` |
| 9 | `feed`, `feed_reserve_empty`, `water_reserve_empty` (dueDay 8) | `[]` |
| 10 | `feed_reserve_empty` | `[]` |

Reading the table:

- Readiness is **live** (it changes every day, with state-derived reasons).
- It settles: chores return `OK`, the reason clears, the clock advances.
- But the herd's health collapses while a readiness-following agent waters/feeds every day the row
  asks. The cause is the reactive signal shown in `07-feedback.md`: the row says `feed_reserve_empty`
  only when the reserve is *already zero* (i.e. after the night that failed its feed/water need), and
  a successful single-day `feed` credit is below the night tick's cold-adjusted need.
- The one failure is structural: day 9's row listed both `feed` and `feed_reserve_empty`; the loop
  attempted the chore twice in one tick, and the second is rejected by `careTaskClaimedThisTick`
  (`animal-care.ts:544-550`).

## Is the mechanic cosmetic?

No — the state mutation is real (`recentTasks` stamped, reserves credited, cost posted, the reason
clears, health and cash move). The problem is that **the readiness row is not the thing the agent
needs**: it does not carry the task id, it collapses the per-reason schedule, and its reserve flags
arrive after the loss.

## Year-scale coverage

`--seed 1` full-year runs are not practical here (~10 s+ per simulated day). There is also no
committed seed-1 365-day reference artifact in the tree (`verification.md#Limitations`). The
evidence above is therefore a fixed-seed 10-day probe plus the source trace; the observations that
fail the lens (vocabulary mismatch, due-day collapse, reactive reserve flags, dead alternative
fields) are all present on day 1–2 and are not season-dependent. `careStatus`'s ages and the clock
are year-relative (`care.ts#clockOrdinal`, `core/calendar.ts#absoluteRunDay`), so the same failure
shape carries across a year.
