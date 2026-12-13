# Findings and fixes

Severity-ranked findings for the worker heat safety lens. All are source-verified against
current `src/`; none is a runtime claim (no run was executed). Counts: **Critical 0, High 1,
Medium 8, Low 4 (13)**.

## High

### S1 - Worker injuries are invisible to `get_safety_status`

- Where: `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 56,
  `get_safety_status`), `src/farmbench/engine/labor-system.ts` (Night injury roll writes a
  local `injuries` counter into `labourManagement` only when a prior record exists).
- Why: `hazards` reads `state.safety.incidents`, which only `recordSafetyIncident` (storage
  explosion, bale-fire spread) increments; the `recentNotices` filter omits `WORKER_INJURY` and
  `WORKER_COMP_CLAIM`.
- Impact: the status tool reports zero incidents through a heat-injury season, and labels an
  incident count as hazards.
- Fix: expose `workerInjuries` and `compClaimsCents` from `labourManagement` (and the worker
  injury fields), include the injury/comp notice codes in `recentNotices`, and rename the
  existing count to `infrastructureIncidents`.

## Medium

### S2 - Any certification grants the full hazard discount
`rollInjury` passes `isSafetyCertified(...)` - true for any of the four certs - into both rate formulas and the severity check. Fix: use the task-relevant certification (or a per-hazard set) instead of a single boolean.

### S3 - Strain certification discount is 0.75, not 0.5
`ergonomicInjuryRate` uses `certified ? 0.75 : 1` while `certifiedRateMultiplier` is 0.5. Fix: call `applyCertifiedDiscount`.

### S4 - Injury kind is calendar-driven, not heat-driven
`kind = kinds[day % 4]` in `rollInjury`; heat only scales probability. Fix: weight `heat_stress` by the heat excess on a hit.

### S5 - One PPE line protects against every hazard
`ppeHazardFactor` returns the best single line's factor for the whole crew; a respirator discounts lacerations and strain, and a fall harness never helps the rate. Fix: hazard-specific PPE lines summed per hazard.

### S6 - A hot week is not observable at the published rates
Base 0.0002, heat at most 1.64x, one draw per worker-night: a hot week has well under a 1% incident chance for a small crew. Fix: calibrate a heat-specific rate or larger slope so the lens bites.

### S7 - Heat reaches nothing else
No worker heat alert, no shade/rest mitigation, no heat effect on illness (`WORKER_ILLNESS_DAILY_RISK` is flat) or owner wellbeing (`advanceOwnerWellbeing` has no heat term). Fix: add the alert, a mitigation action, and heat terms.

### S8 - Owner has no heat exposure and bypasses cert gates
`W-owner` works with `certifications: []` (CDL exempt inside the radius) and wellbeing is hours-only. Fix: apply the same heat/PPE factors to owner hours.

### S9 - `equipment_operation` gate has no caller
`requiredSafetyCertification` publishes it but no production path calls `evaluateWorkSafety` with it; `equipment_training` only gates T2/T3 acquisition. Fix: gate operation or reduce the published claim.

## Low

### L1 - Strain exposure uses shift hours, not worked hours
`workerStrainExposure` reads `worker.shiftHours`. Fix: pass the day's actual hours.

### L2 - No heat threshold or formula published in status
`get_safety_status` shows `heatFactor` only. Fix: add `heatStressThresholdC` and the formula.

### L3 - PPE coverage ignores who is working
Coverage is `allocated / employed heads`. Fix: use scheduled hands.

### L4 - No incident-reporting action and owner-only runs never roll injuries
`recordSafetyIncident` is engine-only; owner-only farms have no hired workers, so the hazard maths never runs. Fix: expose reporting and model owner injury or state the exclusion.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 1 | S1 |
| Medium | 8 | S2-S9 |
| Low | 4 | L1-L4 |
