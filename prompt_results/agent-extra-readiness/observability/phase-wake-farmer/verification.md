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
