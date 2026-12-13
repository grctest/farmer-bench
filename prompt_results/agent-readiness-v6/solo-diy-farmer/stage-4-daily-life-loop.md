# Stage 4 - Daily life loop

Question: are owner fatigue, sustainable hours, rest days and hero-schedule/slip risk real operational constraints, with dispatcher recovery for paused owner orders including critical-alert wake, horizon clamping and rest-day handling?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Owner wellbeing Night | labor system | `advanceOwnerWellbeing` | `src/farmbench/engine/labor-system.ts:394-430`, `:641`, `:1193`; `src/farmbench/engine/wellbeing-system.ts` |
| Status payload | observation | `ownerStatusPayload` | `wellbeing-system.ts:389-450`; `observe.ts:4042` |
| Fatigue capacity | scheduler | `fatigueCapacityMultiplier` (0.5-1) | `src/farmbench/engine/scheduler/capacity.ts:420-440` |
| Slip risk | scheduler | `capacitySlipRisk` | `capacity.ts:430-440` |
| Sleep debt cap | scheduler | `CAPACITY_SLEEP_DEBT_CAP` | `capacity.ts:425-435` |
| Sustainable hours | wellbeing | `SUSTAINABLE_DAILY_HOURS = 10` | `wellbeing-system.ts:12` |
| Overtime band | labor | 12h cap, 1.5x | `src/farmbench/engine/labor.ts:488-491` |
| Sleep request | dispatcher | wake 2-30 days, interrupt none/critical | `src/farmbench/runner/phase-controller.ts:47-70` |
| Critical wake | sleep | `criticalAlertIds` from `criticalWakeAlerts` | `phase-controller.ts:72-75` |
| Horizon clamp | dispatcher | horizon check before day advance | `src/farmbench/runner/dispatcher.ts:1376-1394` |

## What works

- Owner wellbeing advances every phase from the hours actually bound to the owner's orders, with fatigue, stress, sleep debt and consecutive work days persisted and published.
- Fatigue and sleep debt reduce scheduler capacity and raise slip risk, so overwork has a mechanical cost.
- Multi-day sleep is parsed from the same rules the tool validates (2-30 days), suppresses reflection windows, and wakes early on critical alerts or bankruptcy; a horizon-reached run refuses `advance_one_day` with `LIMIT_REACHED` and a recovery tool.
- Overtime is priced at the published 1.5x for the daily settlement.

## What is broken or missing

- **Rest days are not a gate.** `consecutiveWorkDays` is tracked and stress rises, but there is no code that forces a rest day or refuses binding after N days; the "sustainable" 10-hour budget is advisory while the binding ceiling is 18h (stage 1).
- **Hero-schedule/slip risk is priced only through the fatigue multiplier**; the exact slip consequence was not traced.
- **The wake interrupt defaults to critical** even when the caller passes an unknown value (`phase-controller.ts:65-69`), which is safe but hides a typo.
- The wellbeing ruleset gating (`realism_v1` vs standard) was not traced.

## Verdict for this stage

Partially functional: wellbeing is real and capacity-affecting, but rest is a suggestion and the hour ceilings are inconsistent.

## Fixes

1. Make the 12h cap (or a documented rest-day rule) binding and publish why an order is refused.
2. Validate `interrupt` instead of silently defaulting.
3. Document which ruleset activates full wellbeing consequences.

## Regression scenarios

- Positive: after many high-hour days, capacity falls and an alert names `end_day`/sleep.
- Negative: a caller cannot reset fatigue or raise the sustainable budget.
