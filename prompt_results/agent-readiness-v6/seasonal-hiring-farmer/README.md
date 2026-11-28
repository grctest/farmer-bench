# Agent readiness v6 — the seasonal-hiring farmer (prompt 87)

## Overall verdict

Partially functional.

### Technical support

Source-verified: the hire market, onboarding ramp (now published as `rampDaysRemaining`), morale/resignation Night passes, payroll with deadline penalties and workers-comp, and hiring-cost ledger posting are live. Two gaps remain: the emergency resolver is caller-invoked only (no Night trigger), and reliability/no-show values are caller-authored within fixed ranges without a market ceiling. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference (`docs/reference/scripted-year-baseline.json`, README) reports seeds 1–3 unprofitable; no thin-versus-timely-crew persona A/B exists.

## Scope

Prompt 87 stages 1–7; scope limited to hiring timing, onboarding ramps, morale/retention, payroll and emergency cover. Skill training, specialty assignment and production planning are out of scope except where a hiring decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior agent-readiness, code-quality, sales and environmental audits were treated as leads only. Labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled **runtime-probed**.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 2 | 0 | 0 |
| Medium | 0 | 0 | 1 |
| Low | 1 | 0 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | H-02: reliability/no-show facts are caller-authored. |
| 2 market timing | [stage-2-market-timing.md](stage-2-market-timing.md) | Partially functional | H-02: no market ceiling on declared reliability/no-show. |
| 3 onboarding | [stage-3-onboarding.md](stage-3-onboarding.md) | Fully functional | H-03 resolved: `rampDaysRemaining` now published. |
| 4 morale and retention | [stage-4-morale-and-retention.md](stage-4-morale-and-retention.md) | Partially functional | Payroll/morale live; no new finding. |
| 5 payroll | [stage-5-payroll.md](stage-5-payroll.md) | Partially functional | Deadline penalties and comp live; no new finding. |
| 6 emergencies | [stage-6-emergencies.md](stage-6-emergencies.md) | Partially functional | H-01: resolver has no Night caller. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No persona-pure fixed-seed A/B. |

## Top open issues

- H-01 (High): `resolveNightEmergency` has no Night caller; it is a caller-invoked public tool path
- H-02 (High): reliability and no-show odds are caller-authored without a market ceiling
- H-04 (Low): emergency reserve helpers are wired internally but not surfaced as a state readout

## Now-fixed / resolved items

- **H-03 resolved in source:** `onboardingRampDaysRemaining` (`engine/labour-ramp.ts:67`) is now published as `rampDaysRemaining` by the hire tool (`tools/registry/labor.ts:702`) and consumed by `observe-alerts.ts:2206` and `task-assignments.ts:911`. The ramp is observable with a completion path; the stale "constant remaining-days read" gap is closed.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
