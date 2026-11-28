# Overtime-and-fatigue farmer — re-audit (2026-11-28)

Analysis-only reproduction of `prompts/testing_prompts/30-overtime-and-fatigue-farmer.md` against the **current** `src/` and `lat.md/`: book unlimited overtime, skip critical-task review, treat a day-one hire as fully productive. **No source, tests, config, `lat.md/`, golden/reference artifacts or folders outside this one were modified.** Fixes are prose only; no provider was invoked; home life/succession are out of scope.

## Evidence labels

- **source-verified** — direct read of the cited current symbol.
- **runtime-probed** — provider-free `bun` evaluation of a current export (values quoted).
- **committed-artifact** — committed JSON/fixture/manifest read directly; none relied on here.

## Re-audit method

Seed `1` per prompt (no provider). Docs: all non-test `lat.md/*.md` plus root `README.md`, focusing on `machinery-labor.md#Labor`/`#Hiring, morale, and comp`, `scheduler.md#Capacity`, `community-welfare.md#Owner work capacity`, `scoring.md#NAV and outcomes`. Source: `labor.ts`, `delegation.ts`, `labour-ramp.ts`, `scheduler/capacity.ts`, `scheduler/index.ts`, `task-assignments.ts`.

## Verdict table

| # | §3 check | Area | Current result | Verdict | Evidence |
|---|---|---|---|---|---|
| 1 | Fatigue accumulation | `fatigueGainForHours`, `NIGHT_FATIGUE_RECOVERY_POINTS` | Persisted, gates availability at threshold | guarded | source-verified + runtime-probed |
| 2 | Pay withholding | `settleWorkerPay`, `verifyTask` | Unreviewed critical work withholds pay | guarded | source-verified |
| 3 | Onboarding drag | `onboardingRampDays` | Ramp slows a new hand for the full window | guarded | source-verified |
| 4 | Capacity ceiling | `workerAvailable`, `schedulableCrewSlots` | Live path is hours-aware; cited legacy helper takes no hours | partially guarded (spec drift) | source-verified |
| 5 | No free skilled work | dispatch gates | Fatigued/unramped worker cannot complete qualified work at full effect | guarded | source-verified |

## Runtime probe evidence

`fatigueGainForHours(12)` → `20`; `NIGHT_FATIGUE_RECOVERY_POINTS` → `12`. Repository check confirms `schedulableCrewSlots` is re-export-only while `crewSlotsAfterReserves`/`availableCrewHours` are the live authorities.

## Bottom line

Fatigue, pay withholding, onboarding drag and qualification gates all hold in current source. The only finding is spec/symbol drift around the capacity ceiling helper. Details in `findings-and-fixes.md`.

## Files

`fatigue-accumulation.md`, `pay-withholding.md`, `onboarding-drag.md`, `capacity-ceiling.md`, `no-free-skilled-work.md`; `findings-and-fixes.md`.
