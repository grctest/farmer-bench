# Stage 4 — Daily life loop

**Scope:** owner fatigue, sustainable hours, rest days, hero-schedule/slip risk; dispatcher
recovery for paused owner-operated orders, critical-alert wake, horizon clamping, rest-day
handling.

**Stage status: Partially functional** — the models exist and are wired, but the hours they
consume are under-reported (SOLO-05) and the main paused-owner alert is crew-oriented
(SOLO-04).

## Evidence matrix

| Gate | Check | Source evidence | Class |
|---|---|---|---|
| Exposed | `get_owner_status`, `get_wellbeing_status`, observation `owner` block | `observe.ts:1814`, `:1610`, `:6518` | source-verified |
| Exposed | `end_phase` with `wake_in_days` (multi-day sleep), `interrupt: critical\|none` | `clock.ts:10`–`120` | source-verified |
| Reachable | sleep parsing strict: integer 2–30 (1 = single phase, returns null) | `phase-controller.ts:41`–`68` | source-verified |
| Executed | `advanceOwnerWellbeing` advances fatigue/sleepDebt/stress; rest day resets load | `wellbeing-system.ts:66`–`110` | source-verified |
| Executed | `advanceOwnerWellbeingTick` (per-tick hours accumulation; Night reset to 0 after `advanceOwnerWellbeing`) | `labor-system.ts:410`–`455` | source-verified |
| Executed | `workOrderSlipRate` adds overload/sleep-debt; `slipForOperator` feeds `productiveHours` in `runScheduler` | `wellbeing-system.ts:140`–`160`; `scheduler/index.ts:1165`–`1185` | source-verified |
| Executed | Owner exhaustion gate (fatigue ≥ 90 or score < 30): activation refuses `OPERATOR_EXHAUSTED`; scheduler pauses active owner order with reason `operator_exhausted` | `registry-work-order-activation.ts:328`–`345`; `scheduler/index.ts:855`–`872` | source-verified |
| Executed | Critical wake: `criticalAlertIds` reads `criticalWakeAlerts` (zone stress, pen health, active withdrawals) | `phase-controller.ts:71`–`74`; `realism/zone-observation.ts` | source-verified |
| Executed | Horizon clamp: `clampSleepToHorizon` caps `wakeInDays` to remaining horizon; 0 at/over horizon | `dispatcher.ts:869`–`889` | source-verified |
| Executed | `advance_one_day` horizon rejection (`LIMIT_REACHED`); does not cross memory horizon | `dispatcher.ts:1550`–`1572` | source-verified |
| Executed | Multi-day sleep loop guarded by `wakeInDays * MAX_END_DAY_TRANSITIONS`; bankruptcy stops early | `phase-advance.ts:287`–`380` | source-verified |
| Effective | Hero-schedule detection (`heroScheduleDetected`: ≥5 overload days, 0 rest days) exists but has no live caller; `restDayRecommended` is live in status | `wellbeing-system.ts:302`, `:336` | source-verified |
| Effective | Rest day clears fatigue by 18 / sleep debt 25 / consecutive work days 0 | `wellbeing-system.ts:81`–`90` | source-verified |
| Observable | `owner` block exposes fatigue, stress, sleepDebt, slipRate, restDayRecommended, hoursWorked, cap/used | `observe.ts:6518`–`6542` | source-verified |
| Observable | owned-pause alert: `operator_exhausted` branch — text names **`rest_worker` then `delegate_work_order`** | `observe-views.ts:7485`–`7505` | source-verified |
| Persistent | `extendedSystems.wellbeing` survives ticks; invariants clamp to 0–100 | `state/invariants-extra.ts:3175`–`3195` | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool / action | `end_phase` (wake_in_days/interrupt), `advance_one_day`, `get_owner_status`, `get_wellbeing_status`, `get_observation` |
| Schema | wake_in_days integer 1–30 (validator); interrupt enum; per-day rounds reset |
| Dispatcher | sleep loops through `advanceInteractivePhase`; reflections suppressed and counted; bankruptcy wakes; critical alerts wake after a morning if `interrupt === 'critical'` |
| Handler | `advanceOwnerWellbeingTick` per tick; `advanceOwnerWellbeing` at Night |
| Engine mutation | `workedHoursToday` (+2 h/active owner order/tick), fatigue/sleepDebt/stress, consecutiveWorkDays |
| Scheduler / Night caller | labor tick system (`CANONICAL_SYSTEM_ORDER` slot 10, `labor`); scheduler pauses owner at fatigue ≥ 90 |
| Persisted state & invariants | `extendedSystems.wellbeing`; `state.notices` `WELLBEING_STATUS` |
| Observation / alert | `owner` block, `restDayRecommended`, slipRate; `WORK_ORDER_PAUSED` notice |
| Ledger / NAV | owner hours unpriced (`0`); no wellbeing ledger posting |
| Source symbol | `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`, `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick`, `src/farmbench/runner/phase-advance.ts#advanceSleepDays` |
| Evidence class | source-verified |

## Gaps found in this stage

1. **SOLO-05 (High):** actual field hours (scheduler window budget) exceed the owner-hours seam
   (2 h per active order per phase tick), so neither the 10 h sustainable threshold nor the 12 h
   cap is reached by realistic solo work. See `stage-3-work-execution.md` and
   `findings-and-fixes.md`.
2. **SOLO-04 (High):** `paused_operator` with `operator_exhausted` / `operator no longer
   qualified` tells the agent to call `rest_worker` (which is only *available* when a hired hand
   exists, `tools/registry/labor.ts:821`) and `delegate_work_order`. For a solo owner the correct
   recovery is rest (`advance_one_day`/sleep) then `resume_work_order` / `activate_work_order`
   with the same `W-owner`. The provider prompt playbook repeats the same wrong instruction
   (`providers/prompt.ts:155`).
3. **SOLO-08 (Low):** `heroScheduleDetected` is exported but has no live caller; hero-schedule
   detection is therefore only a library/test surface, not an agent-visible signal.

## Gate summary

- **Exposed:** yes.
- **Reachable:** yes (sleep is `end_phase`; status tools are `*`).
- **Executed:** yes (wellbeing advances; sleep/wake works in dispatcher).
- **Effective:** partial — rest/fatigue/sleep models work, but the hours input is under-counted
  and the hero-schedule signal is uncalled.
- **Observable & recoverable:** yes for status; the pause alert is misleading for a solo owner.
- **Settled & durable:** yes.
- **Repeatable & economical:** yes; sleep suppresses reflection windows and is bounded.

