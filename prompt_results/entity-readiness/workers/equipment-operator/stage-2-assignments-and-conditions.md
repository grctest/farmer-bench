# Stage 2: Best/worst assignments and working conditions

## Auditor stance

Seed `farmbench-audit-049-operator`, 365 days. **Stage verdict: Functional (OPE-04 Low).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Spray gate | `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` (`scheduler/index.ts:178-184`), enforced `:372-377` | source-verified | both earned certs required |
| Haul gate | `HAUL_MIN_SKILL = 0.5` (`:181`), `cdlGateForHaul` with 150-mile exemption (`:378-391`) | source-verified | skill + CDL/exemption required |
| Specialty gate | `SPECIALTY_FOR_OPERATION` (`:234-252`), `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6` (`workforce.ts:29-32`) | source-verified | enforced at `:346-360` |
| Hour cap | `withinOperatorDailyShiftCap` (`labor.ts:337-348`), `workerAvailable` `hours ≤ shiftHours×1.5` (`:270-277`) | source-verified | enforced at binding |
| Calibration/cold start | `machinery-system.ts:320,401-423,810,1002,1259,1727` | source-verified | live gates, but in machinery-system not scheduler (OPE-04) |
| Fatigue/cold-start visibility | `buildObservation` publishes skill/certs/fatigue/hours/calibration; machinery risk fields `coldStartRiskPct` | source-verified | visible before committing |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Work-order, field-work and machinery tools registered once. |
| Reachable | Operator employed, qualified and within daily cap; machine serviceable. |
| Executed | Dispatcher → scheduler gate → engine mutation; blocked bindings return specific codes. |
| Effective | Unqualified spray/haul/specialty work does not bind; fatigue and machine risk slow/complicate work. |
| Observable/recoverable | Rejection codes specific; alerts name enabling tools (certify/train/rest/repair/calibrate). |
| Settled/durable | Bindings and machine state persist; runtime survival not probed. |
| Repeatable/economical | Deterministic gates; no run executed. |

## Stage-specific trace

`operatorQualifiedForOperation` enforces the specialty skill floor even with no assigned specialty (`:352-360`), then spray/haul-specific gates (`:372-391`). Cold-start and calibration effects are implemented in `machinery-system.ts` (`coldStartFailureRisk`, `calibrationOverdue`) and consumed in wear/fuel/loss settlement; the prompt's claim that they are scheduler gates is inaccurate (OPE-04). Over-hours beyond `shiftHours × 1.5` are rejected via the daily seam (`labor.ts:337-348`).

## Stage findings and fixes

OPE-04 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a certified operator with machine_operator specialty 0.8 binds a spray work order with a calibrated machine.
- Negative: uncertified spray returns a specific gate failure; a haul below 0.5 skill or beyond 150 miles without CDL is refused.
- Probe status: **not run**.
