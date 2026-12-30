# 04 — Overdue bump

Stage goal: let a dated order go overdue, confirm the priority bump stops at `OVERDUE_BUMP_CAP = 7`, and confirm the cap does not reset at the boundary.

## Source chain

- `carry-over.ts:137` — `OVERDUE_BUMP_CAP = 7`; `work-orders.ts:536` documents `overdueBumps` as a lifetime budget (no reset).
- `src/farmbench/engine/scheduler/index.ts:2388-2455` — each Night:
  1. anchors `dueYearIndex` the first time a dated order is observed overdue (absolute-day math survives the boundary);
  2. if `overdueCancelDue(...)` (`overdueDays > OVERDUE_AUTO_CANCEL_DAYS = 21`) cancels with `overdue_window_closed`;
  3. otherwise raises `priority` by 1 and increments `overdueBumps` while `bumps < OVERDUE_BUMP_CAP`, and emits `OVERDUE_ORDER` with "bump budget spent, priority held" afterwards.
- `observe.ts:5232` / `observe-views.ts:7345` — the observation reports `overdueDays`, `overdueBumps`, `bumpCap`, `bumpsRemaining`, `nextBumpPriority`.

## Probe result (seed 1)

`probe-year-boundary.seed1.out` (`WO-002`, fixture `dueDay 358`, `dueYearIndex 0`; due absolute day 357):

| Clock | `overdueDays` | `overdueBumps` | `priority` | Status |
|---|---|---|---|---|
| year 0 day 360 (setup) | 2 | 0 | 0 | `proposed` |
| year 1 day 2 (7 nights) | 9 | 7 | 7 | `proposed` |
| year 1 day 16 (14 more nights) | 23 | 7 | 7 | `cancelled` (`overdue_window_closed`) |
| year 1 day 18 | 25 | 7 | 7 | `cancelled` |

- The bump budget reached 7 on the seventh Night and held at 7 across the boundary and for the following two weeks: no runaway priority.
- The overdue auto-cancel fired on the year 1 day 15 Night ("WO-002 overdue 22 days; auto-cancelled"), i.e. after the boundary, using absolute-day aging.
- Notices observed: 7 `OVERDUE_ORDER` bump notices (one per bumping Night) plus the cancel notice.

## What works

- The cap is honoured after day 365; `overdueBumps`/`priority` persist across the boundary.
- `dueYearIndex` anchoring prevents a year-0 due stamp from being misread in year 1.

## What is broken or missing

- **Doc/code off-by-one (F4, low):** `lat.md/scheduler.md#Carry-over and resume` says overdue orders "cancel at `OVERDUE_AUTO_CANCEL_DAYS` days", while `overdueCancelDue` uses `overdueDays > OVERDUE_AUTO_CANCEL_DAYS` (`carry-over.ts:577`), so the cancel happens on day 22, not day 21 (probe: "overdue 22 days; auto-cancelled").
- **Defensive default (part of F2):** `absoluteDueDay` treats a missing `dueYearIndex` as crop year 0 (`work-orders.ts:1654`). Orders created in a later crop year without `dueYearIndex` would be evaluated as massively overdue by non-Night callers until the Night pass anchors them. Current tool paths stamp `dueYearIndex` where due dates are set, so this is a latent risk rather than an observed break.

