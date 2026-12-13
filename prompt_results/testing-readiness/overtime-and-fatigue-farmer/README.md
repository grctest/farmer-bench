# Overtime-and-fatigue farmer - testing-readiness audit

Source-only audit of the labour-realness strategy for prompt
`prompts/testing_prompts/30-overtime-and-fatigue-farmer.md`, run against the
current worktree on 2026-12-12.

**Method and limits.** Claims are read from `lat.md/` design docs and from the
TypeScript source at the cited `file:line`. Per the batch RULES no process was
started: the game, dispatcher, test suite and check chain were not run, so
runtime behaviour is *not re-probed*. The prompt's fixed-seed run (`--seed 1`)
is an intent, never an observed execution. The strategy books long days,
skips review of critical work and puts a day-one hire on skilled work.

## Deliverable index

| File | Labour path |
|---|---|
| `fatigue-and-availability.md` | `fatigueGainForHours`, `NIGHT_FATIGUE_RECOVERY_POINTS`, `workerAvailable` |
| `pay-withholding.md` | `settleWorkerPay`, `verifyTask`, Night auto-review |
| `onboarding-ramp.md` | `onboardingRampDays`, hours multiplier, crew capacity |
| `capacity-ceiling.md` | `schedulableCrewSlots`, daily shift cap, dispatch gate |
| `findings-and-fixes.md` | ranked findings with exact file/symbol-level fixes |

## Design context (from lat.md)

- `lat.md/machinery-labor.md#Labor` and `#Hiring, morale, and comp`.
- `lat.md/scheduler.md#Capacity` and `#Crew capacity caveat`.
- `lat.md/community-welfare.md#Owner work capacity`.
- `lat.md/scoring.md#NAV and outcomes` (wage/payroll effects on NAV).

## Verdict

Mostly test-ready. Fatigue does accumulate and gate availability, pay is
withheld on failed critical review, and the 1.5x daily band binds dispatch.
The main source-level defect is a Night double-accrual of the same hours
(F1), plus capacity notes F2/F3.
