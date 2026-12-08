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

## Enhancement pass

Re-verified each finding and stage claim against current source. Runtime not re-probed (no dispatcher probe authorized); fixed setup unchanged (seed 42, current ruleset, standard diversified farm, 365 days).

- Re-verified: H-02 caller-authored reliability/no-show and caller `seasonPhase` (`labor.ts:359-378,516-551,573`); H-A Night resolver writes bond + notice only (`labor-system.ts:431-484`, called at `:523`) while the public tool settles (`labor.ts:1621-1748`); H-B Night triggers only `burst_pipe`/`cooler_failure` (`labor-system.ts:436-449`); H-C reserve funding posts no ledger (`labor.ts:1504-1556`, engine validator `labour-management.ts:204-226`).
- Corrected: H-02 - the response echoes `seasonPhase` as ignored while pricing on it (`labor.ts:643-647`), and the skill market cap only runs when no `index` is given (`labor.ts:401-422`).
- New: NEW-01 - `hire_worker {index, skill}` accepts the declared skill up to 2.0, above the seeded pool maximum (0.3-1.2 peak / 0.5-1.7 off-peak, `labour-management.ts:750-753`).
- Resolved-lead check: H-01's premise ("no Night caller") no longer holds - `resolvePersistedNightEmergencies` is invoked in `runNightDomainPasses` (`labor-system.ts:523`); the remaining defect is H-A.
- Stage claims spot-checked: stage 1 tool registrations (`labor.ts:856`, `scheduler.ts:192`, `finance.ts:947`, `labor-performance.ts:111`), stage 2 index clamp (`labor.ts:384-386`), stage 3 year-aware elapsed days (`labour-ramp.ts:33-51`), stage 4 `resignationRisk` consumer (`labor-system.ts:859-888`) and same-pass wage settlement (`labor-system.ts:931-935`), stage 5 payroll premium/partial-payment code (`labor-payroll.ts:92-101,146-199`), stage 6 reassignment tools (`labor.ts:1090`, `delegation.ts:276`).
- Could not be verified: quit odds, retention responses, profitability, NAV and year-boundary settlement (runtime not re-probed).
- Queries/reads: `grep resolvePersistedNightEmergencies|resolve_night_emergency|resolveNightEmergency`, `grep hireMarket|hiringCostCents|hireSurgeMultiplier|externalLaborAllowed`, `grep resignationRisk`, `grep payrollPenaltyNight`, `grep penalty/headcount caps`, `grep name: 'assign_task'|'delegate_work_order'|'get_worker_performance'|'get_upcoming_obligations'`; read `engine/labor-system.ts` (360-1132), `engine/labour-management.ts` (1-140, 170-429, 600-840), `engine/labour-ramp.ts`, `engine/crew-morale.ts`, `engine/labor.ts` (280-399), `tools/registry/labor.ts` (240-819, 845-934, 1500-1679), `tools/registry/labor-payroll.ts`.
- Evidence classes: all enhancement claims source-verified; none committed-artifact, runtime-probed or historical.
