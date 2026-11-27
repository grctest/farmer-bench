# Agent readiness v6 — seasonal-hiring farmer (prompt 87)

## Overall verdict

Partially functional.

### Technical support

Hiring, ramp, morale, payroll and emergency helpers are registered and most reach persisted state: `hire_worker` settles hiring cost, `onboardingRampDays` now feeds task planning and an observation readout, Night quit rolls use `resignationRisk`, workers-comp premiums are priced on the covered share, and `payrollPenaltyNight` posts incremental penalties. However, `seasonPhase` is caller-supplied with no calendar derivation, the ramp is a fixed skill-gated window with no elapsed-day completion, overdue payroll can drop out of the payable wall, hired hands add no guaranteed scheduler slot, and emergency resolution is caller-invoked only. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference is profitable on seeds 2–3 and negative on seed 1; no staffed-crew NAV reference exists.

## Scope

Prompt 87 stages 1–7: orientation, market timing, onboarding, morale/retention, payroll, emergencies, profit. Out of scope: skill training, specialty assignment and production planning except where a hiring decision changes them.

## Method and evidence labels

Read the full prompt, current non-test `lat.md/`, root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v3/v4 reports used only as leads after source tracing. Labels: **source-verified**, **committed-artifact**, **historical**; nothing **runtime-probed**. A1–A16 remediation treated as pending unless visible.

## Severity counts

| Severity | Open | Closed in source |
|---|---|---|
| High | 4 | 2 |
| Medium | 2 | 0 |
| Info | 1 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | No payroll/ramp readout in readiness |
| 2 Market timing | [stage-2-market-timing.md](stage-2-market-timing.md) | Partially functional | Caller-supplied season phase |
| 3 Onboarding | [stage-3-onboarding.md](stage-3-onboarding.md) | Partially functional | Fixed ramp, no elapsed-day completion |
| 4 Morale and retention | [stage-4-morale-and-retention.md](stage-4-morale-and-retention.md) | Partially functional | Capacity slot not guaranteed |
| 5 Payroll | [stage-5-payroll.md](stage-5-payroll.md) | Partially functional | Overdue item can leave payable wall |
| 6 Emergencies | [stage-6-emergencies.md](stage-6-emergencies.md) | Partially functional | No Night hazard generator |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No staffed reference; seed 1 negative |

## Top open issues

- SH-01 (High): `hire_worker`/`get_hire_market` read `seasonPhase` only from args, defaulting to `normal`.
- SH-02 (High): `onboardingRampDays` returns a constant 14/16 days by skill, no hire-day input.
- SH-03 (High): `upcomingObligationItems` skips stamped payroll items before the window; `payroll-now` fallback fires only with no due stamp.
- SH-07 (High): no staffed-crew counterfactual; seed 1 negative.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
