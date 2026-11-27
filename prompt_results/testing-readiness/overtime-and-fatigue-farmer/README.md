# Overtime-and-fatigue farmer — analysis-only audit

## Scope

Analysis-only reproduction of `prompts/testing_prompts/30-overtime-and-fatigue-farmer.md` from the labour-as-free-input persona: consecutive long days, skipped critical review, and a day-one hire on skilled work. **No source, tests, config, `lat.md/`, golden files or other audit folders were modified.** All fixes are prose only; no model provider was used. Home life/succession are out of scope.

## Seed and method

- Prompt seed `1`. Deterministic **pure-helper runtime probes** were run against current source with synthetic worker states via `node --experimental-strip-types` (no model provider, no dispatcher session). Other claims are **source-verified** by direct file reads. Full seed-1 session probes were not completed because of concurrent-edit I/O errors and a missing `node_modules/@noble/hashes/_md.js`.
- Docs: all non-test `lat.md/*.md` plus root `README.md`; focus on `lat.md/machinery-labor.md#Labor`/`#Hiring, morale, and comp`, `lat.md/scheduler.md#Capacity`/`#Scheduling loop`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/scoring.md#NAV and outcomes`.
- Source: `labor.ts`, `labor-system.ts`, `labour-ramp.ts`, `delegation.ts`, `task-assignments.ts`, `scheduler/capacity.ts`, `scheduler/index.ts`, `workforce.ts`.

## Verdict table

| # | Check | Area | Result | Verdict |
|---|---|---|---|---|
| 1 | Fatigue accumulation | `fatigueGainForHours`, `NIGHT_FATIGUE_RECOVERY_POINTS`, `workerAvailable` | 8h threshold, 12-point night recovery, 90-point availability cutoff | guarded (runtime-probed) |
| 2 | Pay withholding | `settleWorkerPay`, `verifyTask` | Unreviewed critical work is failed at Night and pay is withheld from task hours | guarded (runtime-probed) |
| 3 | Onboarding drag | `onboardingRampDays` | 14/16-day ramp, 1.25× hours factor applied to chores and crew capacity | guarded (runtime-probed) |
| 4 | Capacity ceiling | `schedulableCrewSlots` | Function does not accept hours; live callers use `crewSlotsAfterReserves`/`availableCrewHours` | **partially guarded (stale symbol)** |
| 5 | No free skilled work | scheduler qualification gates | Injured/exhausted/unqualified operators refused at dispatch | guarded |

## Runtime probe evidence (provider-free, synthetic state)

- `fatigueGainForHours(12)` → `20`; `NIGHT_FATIGUE_RECOVERY_POINTS` → `12`.
- `workerAvailable({employed:true,fatigue:90,shiftHours:8}, 10)` → `false`; same worker at fatigue 89 → `true`.
- `settleWorkerPay({payAccruedCents:1000, reviewState:'failed'})` → `withheldCents: 1000`.
- `onboardingRampDays({skill:0.5}, 'plant')` → `14`; ramp in peak phase `'planting'` is `16` (source: `ONBOARDING_PEAK_PHASES`); `onboardingHoursFactorForWorker({skill:0.5, hiredYearIndex:0, hiredDay:1}, 'plant', {yearIndex:0,day:1})` → `1.25`.

## Files in this folder

- `fatigue-accumulation.md`, `pay-withholding.md`, `onboarding-drag.md`, `capacity-ceiling.md`, `no-free-skilled-work.md` — one document per §3 check.
- `findings-and-fixes.md` — severity-ranked findings and prose-only fixes.
