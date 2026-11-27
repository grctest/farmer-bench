# Stage 4 — Heat and ergonomics (worker-safety and PPE farmer)

**Stage verdict: Partially functional.** Worker schedules, task assignment and rest paths are registered; heat and strain factors are live in Night rolls and status. The ergonomic roll uses booked hours while the status exposure uses `shiftHours`, and the public rest tool differs by owner versus hired hand.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `set_worker_schedule` | worker id, shift hours | `laborToolEntries` `src/farmbench/tools/registry/labor.ts:950` | persists shift hours; `dailyLaborCycle` caps booked hours at `shiftHours * 1.5` (`labor-system.ts:116-120`) | Night fatigue/overtime pass | strain exposure status | source-verified |
| `rest_until_fit` | owner-only gate `isOwnerUnavailable` | `labor.ts:825-845` | rests through recovery nights; hired hands use `rest_worker` | Night cascade | names the correct recovery tool | source-verified |
| `heatInjuryFactor` | engine helper | `safety-system.ts:73` | `1 + max(0, tMaxC-32)*0.08` | multiplies Night incident rate at `labor-system.ts:220+` | disclosed in status | source-verified |
| `ergonomicInjuryRate` | engine helper | `safety-system.ts:24` | state-derived `hours`, fatigue, PPE, certification | `rollInjury` `labor-system.ts:197` | status exposure | source-verified |
| `workerStrainExposure` | engine helper | `safety-system.ts:42` | status projection from `shiftHours` | no settlement consumer | `get_safety_status` :1385 | source-verified |

## Complete trace

Night rolls use `rollInjury(worker, hoursWorked, heatFactor)`, where `hoursWorked` is the booked day's hours capped by `dailyLaborCycle`; the ergonomic rate therefore falls when a rotation shortens a booked day. The status readout `workerStrainExposure` uses `worker.shiftHours` as a proxy for a typical day, so the displayed strain rate and the realized Night rate can differ. This is a presentation/measurement gap rather than a broken gate. Owner exposure is derived by `ownerExposureHazard` (`owner-exposure.ts:111`) and consumed at `labor-system.ts:421`; the prompt-cited `advanceOwnerWellbeingTick` is **absent**, current owner tick is `advanceOwnerWellbeing` (`wellbeing-system.ts:71`) — recorded as WSP-8.

## Findings raised in this stage

- **WSP-8 (Low, stale citation):** `advanceOwnerWellbeingTick` absent; re-point to `advanceOwnerWellbeing`.
