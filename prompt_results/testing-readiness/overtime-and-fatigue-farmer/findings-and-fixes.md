# Findings and fixes - overtime-and-fatigue farmer

Ranked by severity. Evidence labels: `source-verified (file:line)`, `runtime-probed`,
`committed-artifact`, `historical`. No Critical or High findings.

## P30-F1 - Medium - Fatigue is charged per assignment, so splitting a long day avoids the 8-hour threshold

- Evidence class: `source-verified (src/farmbench/engine/task-assignments.ts:1076)` +
  `source-verified (src/farmbench/tools/registry/labor.ts:1391-1396)` +
  `source-verified (src/farmbench/engine/labor-system.ts:756-777)` + `runtime-probed`.
- Where: `src/farmbench/engine/task-assignments.ts#planChore`.
- What: fatigue is `fatigueGainForHours(effectiveHours)` of the single chore, then added
  immediately to the worker. The Night `dailyLaborCycle` reads work-order/duty hours, not
  the chore seam, so chore fatigue is never re-priced on the whole day. Two 6-hour chores
  add `0 + 0` fatigue; one 12-hour day adds 20. The shared daily cap only limits total
  hours to `shiftHours * 1.5`, so a worker can do a full 12-hour day of chores at zero
  fatigue and never approach the 90-point availability cutoff.
- Why it matters: the labour-realness guarantee ("fatigue gates capacity") is bypassable
  by how work is sliced, not by how much is done; an agent can keep one hand productive
  indefinitely with short chores.
- Exact fix: price fatigue on cumulative daily hours in `planChore`, e.g.
  ```ts
  const already = operatorHoursWorkedOnDay(state, worker.id, day) +
    (seam?.choreHoursTodayDay === day ? (seam.choreHoursToday ?? 0) : 0);
  const fatigueGain =
    fatigueGainForHours(already + effectiveHours) - fatigueGainForHours(already);
  ```
  so the sum over any set of assignments equals `fatigueGainForHours(total)`. Apply the
  same cumulative form to direct-charge apiary chores.
- Regression scenario: positive - two 6-hour chores yield 20 total fatigue (same as one
  12-hour day) and the second is refused once fatigue would cross 90; negative - a single
  4-hour chore still yields 0.

## P30-F2 - Low - `schedulableCrewSlots` ignores the reserve magnitude and can never return zero slots for positive crew

- Evidence class: `source-verified (src/farmbench/engine/scheduler/capacity.ts:766-779)` +
  `runtime-probed`.
- Where: `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`.
- What: with `reserveHoursPerDay > 0` it returns `max(1, effectiveCrew - 1)`. A 0.5-hour
  and a 100-hour reserve both yield 9 slots for 10 crew, and 1 crew still yields 1 slot
  even if the reserve consumes the whole phase. The reserve in hours is not consulted.
- Why it matters: no live caller today (the module's own docblock redirects new callers to
  `crewSlotsAfterReserves`), but it is exported through the public engine surface, so a
  future caller would silently over-dispatch against an exhausted reserve.
- Exact fix: implement it through the hour budget instead of headcount, e.g. delegate to
  `crewHoursAfterReserves` with a synthetic capacity, or remove/deprecate the export and
  route every caller to `crewSlotsAfterReserves`.
- Regression scenario: positive - a reserve equal to the full crew-day returns 0 slots;
  negative - reserve 0 still returns `effectiveCrew`.

## P30-O1 - Info - Missing hire stamps pin the onboarding ramp at day zero

- Evidence class: `source-verified (src/farmbench/engine/labour-ramp.ts:34-52)`.
- Where: `src/farmbench/engine/labour-ramp.ts#elapsedHireDays`.
- What: when `hiredYearIndex`/`hiredDay` are absent the elapsed days are 0, so
  `onboardingRampDaysRemaining` stays at the full 14/16-day ramp forever for a low-skill
  worker. The hire tool stamps both fields, but restored or externally built state may not.
- Why it matters: a permanent 1.25x hour charge and capacity reduction is the opposite of
  the intended finite drag; it is not exploitable in the agent's favour, but it misprices
  work.
- Exact fix: treat missing stamps as ramp-complete (`return ONBOARDING_RAMP_DAYS` of
  elapsed) or backfill the stamps from the worker's first observed day at load.
- Regression scenario: positive - a worker with no stamps is charged the factor 1.0;
  negative - a freshly hired worker with today's stamps is charged 1.25 for 14 days.

## Observations (no defect)

- Overtime is bounded: `workerAvailable` and `withinOperatorDailyShiftCap` both use
  `shiftHours * 1.5`, and `dailyLaborCycle` truncates anything beyond the cap rather than
  paying it.
- Withholding is real and reconcilable: the probe withheld 16,000c on a failed review and
  `verifyTask` is the only release path.
