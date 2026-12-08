# Verification — phase-wake farmer

## Fixed setup

- Seed 42 (probe would use `--seed 1`); current single ruleset; opening scenario "standard diversified farm"; horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe; no `bun test`/check chain/`lat` CLI).

## What was verified

- `parseSleepRequest` returns null for `wake_in_days <= 1` and defaults `interrupt` to `critical` unless `'none'` (phase-controller.ts:53-70).
- `criticalAlertIds` maps `criticalWakeAlerts` ids (phase-controller.ts:73-75).
- `advanceSleepDays` consults `shouldWakeEarlyForAlerts(criticalWakeAlerts(...))` before and during the sleep (phase-advance.ts:299-354).
- `shouldWakeEarlyForAlerts(..., 'none')` returns false (zone-observation.ts:80).
- `quietDayHint` checks work orders, 3-day deadlines, and `buildZoneAlerts` only (zone-observation.ts:94-124).
- `quietDay` is set in the sleep tool envelope from `quietDayHint(nextState) !== null` (dispatcher.ts:1569).
- The cash-flow high alert exists outside the zone alert set (observe-views.ts:3619-3628).

## What was not verified

- That a critical withdrawal/stress alert actually shortens a seeded multi-day sleep (source proves the call path; a probe would show it).
- Whether a non-zone high alert coexists with a non-null quiet hint in a real run.

## Queries used (rg / grep, scoped)

- `criticalAlertIds|shouldWakeEarlyForAlerts|criticalWakeAlerts|quietDayHint|interrupt|sleep` over `src/farmbench/runner/phase-controller.ts`, `phase-advance.ts`, `dispatcher.ts`
- `criticalWakeAlerts|quietDayHint|shouldWakeEarlyForAlerts` over `src/farmbench/**/*.ts`
- Direct reads: `zone-observation.ts` (1-124), `phase-controller.ts` (40-84), `phase-advance.ts` (270-369), `observe-views.ts` (3619-3629), `engine-support.md` (67-73), `runner-internals.md` (15-21).

## Evidence summary

| Claim | Class | Citation |
|---|---|---|
| Wake helper consumed by sleep path | source-verified | phase-advance.ts:299-354 |
| `none` never wakes | source-verified | zone-observation.ts:80 |
| Single-phase sleeps skip wake | source-verified | phase-controller.ts:53-70 |
| Quiet hint ignores non-zone alerts | source-verified | zone-observation.ts:119 |
| Critical interrupt is zone/pen/withdrawal only | source-verified | zone-observation.ts:62-87 |
| Seeded wake behaviour | not re-probed | — |

## Enhancement pass

Re-verified against current source:

- `criticalWakeAlerts`/`shouldWakeEarlyForAlerts` still filter critical `ZONE_STRESS_ALERT`, critical `PEN_HEALTH_ALERT` and any `WITHDRAWAL_ACTIVE` (`zone-observation.ts:62-69,81-86`); `ZoneAlert.severity` is `info|warn|critical` (`zone-observability.ts:473-481`).
- `advanceSleepDays` still consults the helpers before and during sleep (`phase-advance.ts:299-354`); `interrupt:'none'` still returns false (`zone-observation.ts:80`).
- `quietDayHint` still checks only `buildZoneAlerts` for warn-or-worse noise (`zone-observation.ts:119`); the merged alert set lives in `buildObservationTail` (`observe-views.ts:3392-3457`, returned `4102`).
- `parseSleepRequest` still rejects `wake_in_days <= 1` (`phase-controller.ts:57-63`) while the clock tool advertises and accepts 1-30 (`clock.ts:20,38-50`); `clampSleepToHorizon` can still hand the engine `wakeInDays: 1` (`dispatcher.ts:837-838`).
- The canonical `TERMINAL_WORK_ORDER_STATUSES` is now `observe-views.ts:31`, imported by `observe.ts:2582`, with a third copy at `phase-advance.ts:32` and an inline copy at `zone-observation.ts:97-102`.

Corrected: F07-3's cited owner (was `observe.ts`; now `observe-views.ts:31`) and its copy count (2 -> 3).
Could not re-verify: that a critical withdrawal/stress alert actually shortens a seeded multi-day sleep, and that a non-zone high alert coexists with a non-null quiet hint in a real run. Runtime not re-probed; no dispatcher probe authorized.

Grep/read queries used in the pass: `criticalWakeAlerts|shouldWakeEarlyForAlerts|quietDayHint|criticalAlertIds|parseSleepRequest` over `src/farmbench`; `TERMINAL_WORK_ORDER_STATUSES` over `src/farmbench`; `isCriticalAlert` over `src/farmbench`; `wake_in_days|wakeInDays` over `tools/registry/clock.ts`, `runner/`, `providers/`; reads of `zone-observation.ts:1-140`, `phase-controller.ts:40-89`, `phase-advance.ts:25-45,270-369`, `dispatcher.ts:830-840,1510-1584`, `clock.ts:1-119`, `engine/observe-views.ts:25-44,3388-3420`, `providers/prompt.ts:255-284`, `lat.md/engine-support.md:67-74`, `lat.md/runner-internals.md:15-22`.

Evidence classes after the pass: source-verified 5 findings (4 original + NEW-01), runtime-probed 0, committed-artifact 0, historical 0.
