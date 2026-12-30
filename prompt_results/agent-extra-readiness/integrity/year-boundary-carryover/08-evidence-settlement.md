# 08 — Evidence and settlement

Stage goal: answer whether a fixed-seed year shows TTL, caps, holds and ages intact past day 365, or do they reset at the boundary.

## Fixed-seed evidence (seed 1)

Everything below is `runtime-probed` via the public dispatcher (`probe-year-boundary.seed1.ts` / `probe-resume-read.seed1.ts`), using the committed `seed 1` run seed and disclosed fixtures (clock at day 360; one due date; one option position).

| Check | Pre-boundary | After boundary (year 1 day 2) | Later (year 1 day 16) | Settled? |
|---|---|---|---|---|
| Paused TTL (`WO-001`) | paused at day 360, `pausedYearIndex 0` | `pausedDays 7`, still `paused_operator` | `pausedDays 21` → cancelled on the year 1 day 16 Night | "auto-cancelled after 21 paused days" |
| Machine hold | `machineId` bound | `machineId: null`, `stale: true`, `machineHoldRemainingDays 0` | unchanged | yes, at 7 days |
| Overdue bump (`WO-002`) | `priority 0`, `overdueBumps 0`, due abs 357 | `priority 7`, `overdueBumps 7`, `overdueDays 9` | `overdueDays 23`, bumps still 7, `cancelled` (`overdue_window_closed`) | yes, capped and cancelled at 22 days overdue |
| Resume decision (read path) | — | `hold` (`SMOKE_RESTRICTED`) | `cancel` — "paused 21 days, past the 21-day cap" | consistent always |
| Calendar-keyed lifecycle (option) | `open`, expires year 1 day 5 | `open` | `expired` + `OPTION_AUTO_SETTLED` on the year 1 day 5 Night | yes |
| Legacy paused order (`pausedYearIndex: null`) | — | `pausedDays` returns **0** (would restart the 21-day TTL) | — | **reset — F2** |

## Verdict against the stage question

The bounded carry-over state is **intact past day 365** for orders carrying `pausedYearIndex` / `dueYearIndex`:

- `MACHINE_HOLD_DAYS = 5` survived the boundary (released at 7 absolute paused days).
- `OVERDUE_BUMP_CAP = 7` was honoured before and after the boundary (priority 7 held, no further bumps).
- `AUTO_CANCEL_PAUSED_DAYS = 21` cancelled at 21 absolute paused days across the boundary.
- Calendar-keyed lifecycle records (option expiry) settled on their year-1 expiry date without resetting.
- All live `autoResumeDecision` callers pass `currentYearIndex` (monotonic basis), so the read line and mutate line agree.

Exceptions recorded in `findings-and-fixes.md`:

1. Default 365-day season attempt ends at absolute day 365 (`yearIndex 1, day 1`), so post-boundary Nights never run in the default benchmark — F1.
2. A persisted/legacy paused order without `pausedYearIndex` falls back to crop-year subtraction and restarts the TTL at the boundary — F2.
3. `pause_work_order` always writes an operator pause; weather/zone pause kinds are unreachable through the tool surface — F3.
4. Doc/code off-by-one on overdue auto-cancel (21 vs 22 days) — F4.
5. `structuresWearNight` uses `day % 30` and stretches the cadence across the boundary — F5.
6. No cross-year unit test exists for the paused-order TTL/bump cap — F6.

## Committed seed-1 artifacts read

- `docs/reference/scripted-year-baseline.json`: `seeds: ['1','2','3']`, seed 1 `outcome: completed`, `terminalNavCents 12,064,668`, `profitCents -23,045,970`, `harvestedCropLots 0`, `finalHash 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.
- `docs/reference/consequence-wheat-730d-baseline.json`: seed 1, `days: 730`, day-365 boundary contract (pre year 0 day 365 → post year 1 day 1, no state diff except the clock).

