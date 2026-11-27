# Agent readiness v6 — the seasonal-hiring farmer (prompt 87)

## Overall verdict

Partially functional.

### Technical support

Hiring, onboarding, morale, payroll and workers-comp are live: `hire_worker` uses a seeded pool with a skill ceiling, `onboardingRampDays` has a remaining-days completion helper, `payrollPenaltyNight` is in the Night finance composer, and comp claims are priced. But the Night emergency resolver has no Night caller, and reliability/no-show are caller-authored inside a band without a market ceiling. No runtime probe was run.

### Economic viability

Not established. No thin-versus-timely crew A/B season is published; the committed reference is unprofitable on seeds 1–3.

## Scope

Prompt 87 stages 1–7; hiring timing, onboarding ramps, morale/retention, payroll and emergency cover. Skill training, specialties and production planning are out of scope except where a hiring decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior `agent-readiness*/`, `code-quality*/` and sales/environmental audits were treated as leads only. Labels: **source-verified** (traced in current source), **committed-artifact** (dated repository artifact), **historical** (prior report). Nothing is labelled **runtime-probed**; no test, check chain, script, probe or provider was run.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 2 | 0 | 0 |
| Medium | 1 | 0 | 0 |
| Low | 0 | 0 | 1 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | See stage doc |
| 2 market timing | [stage-2-market-timing.md](stage-2-market-timing.md) | Partially functional | H-02: reliability/no-show are caller-authored without a market ceiling. |
| 3 onboarding | [stage-3-onboarding.md](stage-3-onboarding.md) | Partially functional | H-03: ramp completion is not observable. |
| 4 morale and retention | [stage-4-morale-and-retention.md](stage-4-morale-and-retention.md) | Partially functional | See stage doc |
| 5 payroll | [stage-5-payroll.md](stage-5-payroll.md) | Partially functional | See stage doc |
| 6 emergencies | [stage-6-emergencies.md](stage-6-emergencies.md) | Partially functional | H-01: no Night trigger for the emergency resolver. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No finding ID: persona profitability unproven. |

## Top open issues

- H-01 (High): `resolveNightEmergency` has no Night caller; it is a caller-invoked public tool path
- H-02 (High): Reliability and no-show odds are caller-authored without a market ceiling
- H-03 (Medium): `onboardingRampDays` is live but the ramp is only an input to task/attendance planning
- H-04 (Low): Emergency reserve helpers are wired internally but not surfaced as a state readout

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

