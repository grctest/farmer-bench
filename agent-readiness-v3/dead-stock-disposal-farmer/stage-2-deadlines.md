# Stage 2 — Deadlines

## Intended behavior

Dead stock must be removed inside a severity-scaled 24–72 h window, and a regulator notice-to-comply accrues a fine past its deadline. `lat.md/environmental-systems.md#Waste handling` states that dead stock gets a severity-scaled `deadStockDeadlineHours` and "a notice-to-comply accrues `noticeFineCents` past its deadline," citing `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours`, `#noticeFineCents`. `lat.md/livestock-systems.md#Welfare and husbandry` names the late-disposal fine and the compounding clock. Section 4 asks whether method and timing arguments are expressible and settled with ledger postings.

## What works now

The deadline helpers exist and are correct in isolation: `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours:144` maps severity `0..1` to 24–72 h, `#deadStockCompliance:157` compares elapsed hours against it, and `#noticeFineCents:196` computes `daysLate × dailyFineCents`. The actual disposal action accepts timing implicitly via the current clock and posts an assessment: `husbandry_task task=dispose` calls `disposalClock` (`src/farmbench/engine/livestock-husbandry.ts#disposalClock:916`), returns `DISPOSAL_LATE` with `fineCents: 15_000` when past the window, and charges it to `losses` through `payCost` (`src/farmbench/tools/registry/animal-care.ts:399-405`). In the seed-1 probe, calling dispose on day 26 with an 18-day-old death returned `DISPOSAL_LATE`, `fineCents: 15000`, and reduced cash by the fine plus method cost; in `realism_v1` the compounding deadline additionally produced real notices and fines (see stage 4).

## What is broken or missing now

**The deadline is not severity-scaled in any live path.** Every caller hard-codes `0.5`: `disposalClock` calls `deadStockCompliance(0.5, hoursElapsed)` at `src/farmbench/engine/livestock-husbandry.ts:946`; `staleDisposalClock` calls the same at `:1009`; `DISPOSAL_COMPOUND_DEADLINE_DAYS` is `deadStockDeadlineHours(0.5) / 24` at `:981`. The probe confirmed `deadStockDeadlineHours(0.5) === 48` hours (2 days). So the live window is a flat 48 h for every carcass regardless of condition severity, while docs promise 24–72 h and the `DISPOSAL_LATE` note literally says "past the 72 h rule" (`livestock-husbandry.ts:951`). The persona's severity-scaled deadline edge has no severity input to express.

**Notice-to-comply fines are dead code.** `NOTICE_TO_COMPLY_DAYS` (`:25`), `#noticeToComplyDeadline` (`:181`), `#noticeToComplyPassed` (`:187`), and `#noticeFineCents` (`:196`) in `waste-system.ts` have no callers anywhere in `src/farmbench` other than re-export in `src/farmbench/public/engine-operations.ts:245`. No state entity issues a notice-to-comply, so the advertised fine never accrues in a run. The only fines observed in the seed-1 probe were the spill penalty (2,500c) and the compounding fines under `realism_v1`.

**Timing is not an expressible tool argument.** The dispose action reads the clock from state, not from the agent; there is no way to declare "disposed at hour X" or to schedule disposal before the deadline. The agent can only act on the current tick, and the clock it would need to time that action is not surfaced (stage 1).

## Exact fixes

1. Thread a severity value through the live callers: add `conditionSeverity` to `DisposalClock` input and `StaleDisposal` computation, derive it from the herd's `conditionScore`/`healthPct` at the death ordinal, and pass it to `deadStockCompliance` at `livestock-husbandry.ts:946` and `:1009`. Publish the resulting per-carcass deadline in `buildObservation` (stage 1) so a "severity-scaled" rule is actually agent-visible.
2. Fix the `DISPOSAL_LATE` note at `src/farmbench/engine/livestock-husbandry.ts:951` to state the real 48 h severe-end window (or, after fix 1, interpolate it), removing the 72 h contradiction.
3. Wire a notice-to-comply entity into the waste Night pass: when `advanceWasteNightTick` (`src/farmbench/engine/waste-system.ts:251`, called from `src/farmbench/engine/finance/lending-night.ts:107`) finds an overdue duty, record an issued day on `extendedSystems.waste` and call `noticeFineCents(issuedDay, currentDay, DAILY_FINE_CENTS)` once per notice with a balanced posting to `fines`/`cash`.
4. Add a `deadlineHours`/`deadlineDay` input to `husbandry_task task=dispose` only if the design wants retroactive declaration; otherwise make the enabling tool (`get_observation` disposal alert) publish "hours remaining" so timing is an informed choice rather than a hidden clock.
