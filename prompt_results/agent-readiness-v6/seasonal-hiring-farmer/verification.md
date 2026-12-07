# Verification

## Fixed setup

Seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed**.

## What was verified (source-verified)

- `hire_worker` is registered, gated by `externalLaborAllowed`, and validates role, index, skill band, wage band, certifications, headcount and duplicate ids.
- Declared skill is market-capped; reliability and no-show are not (H-02).
- Onboarding ramp has a real elapsed-day completion path and feeds task planning and observation.
- `pay_payroll` supports partial payment, separate comp premium, retry and penalty high-water reset; `payrollPenaltyNight` is called from the finance system.
- A Night caller for `resolveNightEmergency` exists (H-01 resolved) but settles no cost or loss (H-A); `night_calving` has no Night trigger (H-B); the bond is not escrowed (H-C).

## What was not verified

- No runtime behavior: no dispatcher probe, `bun test`, check chain, model provider or lat CLI.
- Profitability, NAV, year-boundary payroll state or terminal settlement.
- Which Night roll consumes `resignationRisk`, or that timely pay changes retention in practice.

## Search queries used

- `PAYROLL_DEADLINE_DAYS|resolveNightEmergency|setLabourReserve|hire_worker|pay_payroll|onboardingRampDays`
- `night_calving`
- `payrollPenaltyNight`
- `export function (externalLaborAllowed|hireMarketPoolSize|hireMarketCandidate|hireSurgeMultiplier|hiringCostCents|setLabourReserve|resolveNightEmergency|reserveDrawCostCents|payrollPenaltyCents|workersCompPremiumCents|workersCompClaimCents)`
- `name: '(get_hire_market|get_action_capacity|get_upcoming_obligations|set_worker_schedule|assign_task|delegate_work_order|manage_workforce)'`

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage facts |
| committed-artifact | none used |
| runtime-probed | 0 |
| historical | prior H-01/H-02/H-03 leads |

## Limits

Source-only: defects and impossibilities are provable; runtime success and profitability are not.
