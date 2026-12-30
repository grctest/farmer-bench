# 02 — Care status source (`careStatus`)

**Verdict: partially works.** `careStatus` correctly derives ledger ages, health penalties and a `reasons` list, and the list reaches observation. But the reasons mix two vocabularies, one of them (`feed_reserve_empty` / `water_reserve_empty`) is reactive and not part of the scored penalty, and none of the reasons is a callable `husbandry_task` id in all cases.

## Contract

- `lat.md/community-welfare.md#Animal care` — "`careStatus` penalizes feed gaps beyond 1 day (up to 2/day) and water gaps beyond 1 day (up to 3/day), plus 0.25/day for bedding older than 7 days; a herd with no ledger is not retroactively punished."
- `lat.md/livestock.md#Herds` — "`get_herd_status` publishes each herd's ledger-derived care ages, neglect flag and reasons from `careStatus`".

## Source trace

`src/farmbench/engine/care.ts`:

| Symbol | Line | Behaviour |
|---|---|---|
| `careStatus` | 399 | computes `lastFedDays`, `lastWaterDays`, `lastBeddingDays`, `lastVetDays`, `lastInspectionDays`, `healthPenaltyPerDay`, `neglected`, `reasons` |
| `reasons.push('feed')` | 409 | when `lastFedDays > 1`, penalty +0.5/day (cap 2) |
| `reasons.push('water')` | 413 | when `lastWaterDays > 1`, penalty +1.0/day (cap 3) |
| `reasons.push('bedding')` | 417 | when `lastBeddingDays > 7`, penalty +0.25 |
| `reasons.push('pen_cleaning_due')` | 420 | when `penCleaningDueDays(...) !== null` — the same `lastBeddingDays > 7` condition as `bedding` |
| `reasons.push('vet')` | 423 | when health < 70 and vet gap > 7 |
| `reasons.push('inspection')` | 426 | when `lastInspectionDays > 14` |
| `reasons.push('feed_reserve_empty')` | 433 | when `feedReserveKg <= 0` (no ledger required) |
| `reasons.push('water_reserve_empty')` | 436 | when `waterReserveL <= 0` (no ledger required) |
| `penCleaningDueDays` | 345 | `days - 7` when bedding older than 7 days |

`neglected` is `healthPenaltyPerDay > 0`. Notes:

- `bedding` and `pen_cleaning_due` are pushed for the **same** condition; the second is redundant and has no task counterpart.
- `feed_reserve_empty` / `water_reserve_empty` widen `reasons` only; they do not set `neglected` or `healthPenaltyPerDay`. The in-code comment says this is intentional so scoring is unchanged.
- Reserve emptiness is checked at `<= 0`. A herd that has been fed a full day's baseline need is flagged only *after* the night consumption has emptied the reserve — i.e. after the loss.

## Live-caller chain

`careStatus` → `observe-views.ts:7250` (`herdCare` row builder) → `observe.ts:5264` `herdCareWithDueDay` → `observe.ts:6499` `readiness.herdCare`; plus `registry/foundation.ts:522` (`get_herd_status`), `livestock-welfare.ts`, `livestock-tick.ts`, `registry/animal-care.ts`.

So the helper is live and reaches the agent — the defect is in what it emits, not whether it is called.

## Runtime probe (`probes/probe-02-care-status-and-observation.seed1.out`)

Day 1, seed 1, layer herd `H-001` (60 head, reserves 0):

```
careStatus.reasons = ["feed_reserve_empty", "water_reserve_empty"]
readiness.herdCare[0] = { due: [...same...], enablingTool: "husbandry_task",
                          dueYearIndex: 0, dueDay: 1, lastDone: null,
                          overdueDays: 0, daysUntilDue: 0 }
```

Crafted multi-debt herd (day 20: fed day 17, watered day 18, bedding day 10, inspected day 1):

```
careStatus.reasons = ["feed","water","bedding","pen_cleaning_due","inspection"]
expected per-reason due days: feed 18, water 19, bedding 17, pen_cleaning overdue, inspection 15
observed: dueDay 15, lastDone { reason: "inspection" }, overdueDays 5, daysUntilDue -5
```

The source and the probe agree: the whole per-reason schedule exists in `careStatus`'s inputs but is not carried into the row (see `03-readiness-in-observation.md`).

## Findings

- **F2 (High)** — one `dueDay` for many different chores (see `findings-and-fixes.md`).
- **F5 (Medium)** — `bedding` and `pen_cleaning_due` duplicate one condition, and `pen_cleaning` is never named as the resolving chore.
- **F4 (High)** — reserve-empty reasons are reactive (`<= 0`) and carry no lead time, so readiness-driven loops miss the night on which the loss occurs.
