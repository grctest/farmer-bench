# Stage 5 — Fatigue, recovery and overtime

**Status: Partially functional** (source-verified only).

Fatigue and recovery are live mechanics; overtime on the per-cut path is
double-charged because both `postFlowerCutLabour` and the Night
`dailyLaborCycle` add the overtime premium.

## Evidence matrix

| Requirement | Symbol | Current behaviour | Evidence |
|---|---|---|---|
| Fatigue per hour | `src/farmbench/engine/labor.ts#fatigueGainForHours` | `5 × max(0, hours − 8)`, capped 100. Applied by `updateWorkerDay` and `dailyLaborCycle`. | source-verified |
| Night recovery | `src/farmbench/engine/labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS` | `12` points shed at Night via `nightFatigueAfterRecovery`. | source-verified |
| Overtime multiplier | `OWNER_OPERATOR_BANDS.overtimeMultiplier` (`catalog/data/labour/labour.json`) | Read by `updateWorkerDay` and `dailyLaborCycle`. | source-verified |
| Fatigue changes safety | `src/farmbench/engine/safety-system.ts#safetyIncidentRate`, `#ergonomicInjuryRate` | `(1 + fatigue/100)` on the Night injury roll; fatigue ≥ 90 makes `workerAvailable` false; `workerSkillFactor` also debits by fatigue. | source-verified |
| Repeated cuts accumulate | `worker.fatigue` persisted on `WorkerState`; `updateWorkerDay` adds incrementally. | Yes across bloom windows. | source-verified |
| Overtime charged once | `postFlowerCutLabour` → `updateWorkerDay(...overtimeMultiplier)`; Night `dailyLaborCycle` adds overtime premium again | Two charges for the same hours. | source-verified |

## Trace

- `postFlowerCutLabour` calls `updateWorkerDay(worker, { hoursWorked: hours,
  overtimeAllowed: true, overtimeMultiplier: OWNER_OPERATOR_BANDS.overtimeMultiplier })`.
  For a 12 h cut on an 8 h shift: `regularHours = 8`, `overtimeHours = 4`,
  pay = `8w + 4w×1.5` and fatigue += `5 × 4 = 20`.
- At Night, `bookedHours = max(operatorHoursWorkedOnDay(...), rawHours)` still
  contains the 12 h (the daily seam is cleared only at the end of the Night
  pass), so `dailyLaborCycle` computes `overtimeHours = 4` and adds
  `overtimePremiumCents = 4 × w × (1.5 − 1)` to `payAccruedCents` again.
  Net effect: 4 h of overtime is paid as 2.0× rather than 1.5×.
- Fatigue: `updateWorkerDay` during the posting already added `5 × (12 − 8) = 20`;
  the Night `dailyLaborCycle` then sets fatigue to
  `min(100, worker.fatigue + fatigueGainForHours(cappedHours))` on the *updated*
  worker, i.e. +20 again. Fatigue is also double-counted for the same cut.
- Recovery then sheds 12 points at the end of the Night pass, so a single 12 h
  cut ends the night at `0 + 20 + 20 − 12 = 28` instead of the intended `8`.

## Finding

FCC-10 (Medium): a single flower cut books its overtime premium and fatigue
gain twice — once in `postFlowerCutLabour`'s `updateWorkerDay` and again in the
Night `dailyLaborCycle` reading of `operatorHoursWorkedOnDay`.

## Fix (exact)

In `src/farmbench/engine/labor-system.ts#dailyLaborCycle`, do not re-apply
fatigue/overtime for hours already settled by a synchronous per-cut posting:
either have `postFlowerCutLabour` record `paidHours: 0` into the daily seam and
let the Night pass own overtime/fatigue, or have `dailyLaborCycle` skip hours
already captured in `payAccruedCents` for that day. Add an invariant that the
sum of posting hours equals `operatorHoursWorkedOnDay` for the day.

## Regression scenarios

- **Positive:** a 12 h cut on an 8 h shift adds `4w×1.5` of overtime and 20
  fatigue points, then Night recovery leaves 8; total payroll = `8w + 6w`.
- **Negative:** re-running `dailyLaborCycle` in the same Night must not add a
  second overtime premium for the same already-settled cut.
