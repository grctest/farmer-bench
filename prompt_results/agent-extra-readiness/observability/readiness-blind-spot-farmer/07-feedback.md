# 07 — Feedback after the chore

**Verdict: works, but only for the state the row describes; the row is silent about the loss that happens between observations.**

## Contract

- `lat.md/tools.md#Observations` — `buildObservation` is rebuilt per round; "the provider loop rebuilds this view per round".
- `lat.md/community-welfare.md#Animal care` — `careTaskClaimedThisTick` prevents a same-tick double claim; `careStatus` is derived from the stored ledger.

## Source trace

- `recordCareTask` (`src/farmbench/engine/care.ts:515`) stamps `lastFed*`/`lastWaterCheck*`/
  `lastBedding*`/`lastInspection*`/`recentTasks`; `creditCareReserves` (`care.ts:615`) credits the
  reserve; `husbandry_task` posts cost (`animal-care.ts` L600+).
- The next `buildObservation` re-runs `careStatus` through `observe-views.ts:7250` and rebuilds
  the row. When no reason remains, the row drops out because of the inclusion filter at
  `observe-views.ts:7250`.
- The handler's own response also carries the post-chore `care` object for immediate confirmation.

## Runtime probe (`probes/probe-03-reason-to-task.seed1.out`)

After the five mapped chores:

```
before: due ["feed","water","bedding","pen_cleaning_due","inspection"], dueDay 15, neglected true
after:  rowPresent false  (no further reason, health path clear)
```

`probe-04` confirms the same every day: `dueAfter: []` once the listed chores succeed, and the row
reappears on the next morning only when a reason is present again.

## Feedback is coarse

- There is no field that says "resolved"; the row simply disappears or its `due` array shrinks.
- The `due` array names reasons, so a shrinking list uses the same non-task vocabulary; the agent
  must still infer which chore cleared.
- `probe-04` day 9: the row listed both `feed` and `feed_reserve_empty` simultaneously. The loop
  attempted `husbandry_task feed` for each; the second returned `PRECONDITION_FAILED` (code at
  `animal-care.ts:544-550`, `care task already recorded for this tick`). A naive "one chore per
  reason" agent therefore trips a rejection on a row that is internally consistent with itself.

## The silent window (`probes/probe-05-readiness-says-fed-but-starving.seed1.out`)

Day 1 seed 1, `H-001`:

```
start:            health 100, feedReserveKg 0,   waterReserveL 0,   due [feed_reserve_empty, water_reserve_empty]
after feed:       health 100, feedReserveKg 6.6, waterReserveL 0,   due [water_reserve_empty]
after one night:  health  82, feedReserveKg 0,   waterReserveL 0,   due [feed_reserve_empty, water_reserve_empty]
```

The 6.6 kg credited on day 1 (`60 head × 0.11 kg/head/day`, the catalog `daily_feed_kg_per_head`) is
exactly one baseline day. The night tick needs `(head * daily)/4` per tick plus a cold-weather uplift
(`livestock-tick.ts:404`, `:1414`, `MONOGASTRIC_COLD_UPLIFT = 0.2` in `grazing.ts:131`), so the
herd is `starved` on the night (`livestock.ts:274-278`) and loses 2.5 health plus condition drift
while the readiness row was showing it as fed. Readiness has no field for "fed but below need": `feed`
only fires when `lastFedDays > 1` (`care.ts:408`), and `feed_reserve_empty` only when the reserve is
exactly 0 (`care.ts:431`).

## Finding

- **F4 (High)** — the readiness signal is reactive and lossy: it never warns that the credited
  reserve is below the night's need, and it reports "no feed due" during the loss.
- **F5 (Medium)** — duplicate reasons for one chore produce a same-tick `PRECONDITION_FAILED` for a
  follower that tasks every reason literally.
