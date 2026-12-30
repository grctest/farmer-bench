# 02 — Deadstock clock: is `deadStockDeadlineHours` a live, enforceable deadline?

## What the docs promise

`lat.md/environmental-systems.md#Waste handling` — "dead stock gets a severity-scaled `deadStockDeadlineHours`" and "a notice-to-comply accrues `noticeFineCents` past its deadline". The intended shape is a window the agent can act on and that has a cost when missed.

## Source trace

- `deadStockDeadlineHours(conditionSeverity)` (`src/farmbench/engine/waste-system.ts:379`) returns a value in `[24, 72]` hours, interpolated from `DEAD_STOCK_DEADLINE_MIN_HOURS` / `DEAD_STOCK_DEADLINE_MAX_HOURS`; `deadStockConditionSeverity` (`:361`) derives 0..1 from `healthPct` or `disease.severity` (0.5 when healthy/unknown).
- **Live callers:**
  - `predation.ts#deadStockDisposalGate` (`:839`) → `advancePredationNight` (idempotent `DEAD_STOCK_OVERDUE` notice) and `predationAlerts` (`deadlineHoursRemaining`).
  - `observe-views.ts` disposal slice (`:2335`).
  - `livestock-husbandry.ts#disposalClock` (`:1488`, `DISPOSAL_LATE` → 15,000c fine) and `#staleDisposalClock` (`:1590`, drives `advanceDisposalCompounding`).
  - `waste-system.ts` night inspection (`:689`) — **hard-codes `deadStockDeadlineHours(0.5)`**, ignoring the herd's real severity.
- `lat.md` also names `advanceDisposalCompounding`-shaped nightly enforcement in `livestock-husbandry.ts`: it posts `disposalCompoundCharge` (base 1,500c, ×1.5 per late day, cap 30,000c), records a neighbour complaint, and seeds an enteric outbreak.

## Seed-1 evidence

- `deadStockDeadlineHours(0.5) = 48`; `deadStockCompliance(0.5, 48) = true`, `deadStockCompliance(0.5, 49) = false`.
- Night tick created `MV-H-001-1` (`kind: 'death'`, 3 head, day 1); `uncollectedCarcassCount = 1`.
- With `manage_predation action=register`, the alert published: `"1 undisposed carcass(es) on H-001; 9h remaining of 33h dead-stock deadline"` — severity 0.18 (health 82) → 33h.
- Single stale death injected at day 5: `disposalCompoundingPreview` = `DISPOSAL_DUE`, `daysLate: 2`, `wouldBeChargeCents: 3375`, `entericPressure: 0.06`; `disposalClock` = `DISPOSAL_LATE`, `fineCents: 15000`, `daysSinceDeath: 4`.
- **But** on the next Night the compounded charge did not post (no `DISPOSAL_COMPOUND` notice in the probe output) and `husbandry_task dispose` returned `DISPOSAL_OK` with `daysSinceDeath: 1`.

## Problems

1. **Enforcement reads the latest death, not the oldest.** `staleDisposalClock` (`livestock-husbandry.ts:1605`) and `disposalClock` (`:1519`) compute `Math.max(...remaining)`; only `predation.ts#deadStockDisposalGate` and the waste inspection use the oldest. In the seed-1 layer flock, nightly deaths (days 1–4) keep the clock `DISPOSAL_ROUTINE`/`DISPOSAL_OK` forever, so compounding never fires while a carcass is days old.
2. **Deadline is only visible after the predation opt-in.** Until `manage_predation action=register`, no alert and no `DEAD_STOCK_OVERDUE` notice exists.
3. **Two deadline formulas in one Night.** `waste-system.ts:689` evaluates the night inspection against `deadStockDeadlineHours(0.5)` and counts `disposes >= deaths.length` instead of pairing — so a real herd judged at severity 0.8 gets the wrong window, and a pre-existing dispose row can mask a later death.
4. **Preview publishes a hard-coded deadline.** `disposalCompoundingPreview` returns `deadlineDays: DISPOSAL_COMPOUND_DEADLINE_DAYS` (2) even when the computed window is 33h or 72h.
5. **`deadStockDisposalGate` ignores `disease.severity`** (uses only `healthPct`), while the observation slice and `staleDisposalClock` use both.

## Fixes

- Change `disposalClock` and `staleDisposalClock` to pick the **oldest** remaining death (`Math.min`, or use the already-paired first ordinal). Add a regression test: deaths day 1 and day 4 at day 6 must be late.
- Compute severity per herd in `waste-system.ts` (`deadStockConditionSeverity({healthPct, diseaseSeverity})`) and use pairing (`pairedDisposalClear`) instead of a count comparison.
- Publish `deadlineDays` from `deadStockDeadlineHours(severity) / 24` in `disposalCompoundingPreview`.
- Pass `diseaseSeverity` into `deadStockDisposalGate`'s severity call.
- Surface the deadline (hours remaining) on `get_herd_status` per herd regardless of predation registration.
