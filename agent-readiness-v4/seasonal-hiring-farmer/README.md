# Seasonal-hiring farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of prompt 87 (`prompts/87-seasonal-hiring-farmer.md`): can a peak-season staff manager hire into depth, ride onboarding ramps, protect morale and settle payroll on time to beat a 365-day season?

## Scope

- In scope: the seven prompt §3 stages and the §4 symbols in `labour-management.ts`, `labour-ramp.ts`, `labor.ts`, `labor-system.ts`, `scheduler/capacity.ts`, `tools/registry/labor.ts`, `buildObservation` and Night wellbeing/finance passes.
- Out of scope: skill training, specialty assignment, safety-exposure management and production planning except where a hiring decision changes them.

## Method

1. Read the prompt in full and the v3 `seasonal-hiring-farmer/` README, findings and all seven stage docs; v1/v2 have no folder for this prompt. Sibling `crew-development-farmer` and `large-crew-multi-foreman-farmer` v3 findings were consulted for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) to learn which v3 findings were fixed after v3.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree, including `docs/reference/scripted-year-baseline.json`.
3. No scenario-specific runtime probe was rerun in v4; findings are **source-verified, runtime not re-probed** (v3 seed-1 probes are retained as historical evidence, not treated as fresh results). No probe result is fabricated.

## Fresh bottom line

Two v3 findings are now closed: **SH-4 FIXED** (the Night quit roll gates on `resignationRisk(fatigue, payrollOverdueDays)` at `src/farmbench/engine/labor-system.ts:763-769`) and **SH-7 FIXED** (workers-comp premium is priced on the covered share of settled pay at `src/farmbench/tools/registry/labor-payroll.ts:60-80`). Hiring market, surge, onboarding flag, reserve/emergency settlement, payroll accrual and claims remain mechanically live. The central promise — that *timing* is the edge — is still only partly delivered: market phase is still a caller-supplied magic string (SH-1, though `get_hire_market` now echoes `seasonPhase`/`isPeak`), the onboarding ramp is still skill-gated and never elapses with days (SH-2), and overdue wages still vanish from the payable wall exactly when due (SH-3). One hire still does not add a schedulable work-order slot (SH-5), crew pay state is still absent from observation (SH-6), emergencies remain manual-only (SH-8), and the reference year is no longer uniformly unprofitable (seed 1 −478,835c, seeds 2/3 positive) but has no staffed-crew reference (SH-9 PARTIAL). No NEW or REGRESSED defects.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| SH-1 | High | still-open | Market phase still caller-supplied; `isPeak` now echoed but not calendar-derived. |
| SH-2 | High | still-open | Onboarding ramp still skill-gated, no elapsed-days input. |
| SH-3 | High | still-open | Overdue wages still filtered from obligations and cash-flow. |
| SH-4 | Medium | FIXED | Quit roll now uses reported resignation risk and pay lateness. |
| SH-5 | Medium | still-open | One hire still does not raise `schedulableCrew`. |
| SH-6 | Medium | still-open | No consolidated crew pay/deadline readout. |
| SH-7 | Low | FIXED | Comp premium now priced on covered share of pay. |
| SH-8 | Info | still-open | Night emergencies still only on explicit tool calls. |
| SH-9 | Info | PARTIAL | Floor enforced, seeds 2/3 profitable; no staffed-crew reference. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Hire market, roster, fatigue/pay state, depth and gaps |
| [stage-2-market-timing.md](stage-2-market-timing.md) | Pool size, surge multipliers, candidate skill vs peak needs |
| [stage-3-onboarding.md](stage-3-onboarding.md) | Ramp days before new hands reach full productivity |
| [stage-4-morale-and-retention.md](stage-4-morale-and-retention.md) | Morale bands, resignation risk, attrition coupling |
| [stage-5-payroll.md](stage-5-payroll.md) | Deadline visibility, penalty, comp premium and claims |
| [stage-6-emergencies.md](stage-6-emergencies.md) | After-hours coverage, reserves, urgency premiums |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed NAV and whether timing pays |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **High** — a load-bearing mechanic for this strategy is missing or inert.
- **Medium** — a competent agent can proceed, but the loop is degraded or misleading.
- **Low / Info** — robustness, cohesion, calibration or evidence caveats.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.
