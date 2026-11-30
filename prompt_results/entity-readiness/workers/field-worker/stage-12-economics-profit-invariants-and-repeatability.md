# Stage 12 — Economics, profit, invariants and repeatability

Scope: reconcile field wages, onboarding inefficiency, fatigue-driven lost capacity and penalties against crop work completed; report support and economics separately. `source-verified` mechanics; no runtime run.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wages | `ROLE_WAGE_BAND.field='field'` (`labour-management.ts:139-145`) | source-verified | 1500–2600¢ when catalog present |
| Ramp inefficiency | `ONBOARDING_HOURS_MULTIPLIER=1.25`, vague 1.5× (`labour-ramp.ts:20`, `task-assignments.ts:190`) | source-verified | priced but not capacity-budgeted (FW-02) |
| Fatigue | `fatigueGainForHours` (`labor.ts:136-141`), recovery conditional (`labor-system.ts:1020-1030`) | source-verified | lost capacity modelled (FW-04) |
| Penalties/comp | `payrollPenaltyCents`, `workersCompPremiumCents` | source-verified | quoted (FW-05) |
| Ledger/NAV/invariants | `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | source-verified | cash from ledger; no runtime check |
| Reference profitability | `README.md`, `CHANGELOG.md` | committed-artifact | scripted seeds are dated, not field-worker economics |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | payroll, workforce, field-work, observation tools |
| Registration / availability | respective registries |
| Handler | dispatcher → wage/field-work handlers |
| Engine mutation | Night accrues wages; crop/soil state changes |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | seams persist in source; durability not runtime-probed |
| Observation / alert | wage/ramp/fatigue/pending soil tests disclosed |
| Ledger/NAV settlement | one wages line per `pay_payroll`; comp claims at Night |
| Evidence class | source-verified mechanics; economic result unproven |

## Stage-specific accounting (source-derived, not a run)

A ramping `field` hand costs 1.25× hours (1.5× with vague instructions) and sheds −12 fatigue only under the Night conditions in `labor-system.ts:1020-1030`; wages accrue at the field band with penalties quoted and cash debited at `pay_payroll`. Whether completed crop-work value exceeds these costs was not run. No profitability claim is made.

## Findings

FW-07 (High), FW-02/FW-04/FW-05 (Medium), FW-01 (Low), generic-reference caveat. See `findings-and-fixes.md`.

## Regression scenarios

- Positive (authorized operator): fixed-seed 365-day run posts one wage line per settlement and stable NAV across the year boundary.
- Negative: sub-skill binding and out-of-band wage leave cash unchanged; pending soil test is not lost on quit.
- Probe status: **not run**; economic viability **not established**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FW-01`, `FW-02`, `FW-04`, `FW-05`, `FW-07`. No runtime provider or full suite was run.
