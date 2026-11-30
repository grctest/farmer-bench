# Stage 6 — Payroll, morale and retention

Scope: verify foreman wages settle once from the hired band, penalties/comp apply, and morale/resignation risk are live. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wage band | `ROLE_WAGE_BAND.foreman = 'machinery'` (`labour-management.ts:139-145`) | source-verified | 1800–3200¢/hr catalog band |
| Payroll settlement | `settleWorkerPay` (`labor.ts:317-359`), Night loop (`labor-system.ts:1055-1078`) | source-verified | wages posted once; failed review withholds |
| Penalties/comp | `payrollPenaltyCents`, `workersCompPremiumCents` (`labour-management.ts`) | source-verified | quoted at Night, posted by finance/pay path |
| Morale/retention | `moraleBand`, `resignationRisk` (`crew-morale.ts`) | source-verified | fatigue/late-pay attrition |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `pay_payroll`, `set_workers_comp`, `manage_workforce` |
| Registration / availability | labor-payroll/workforce registries |
| Handler | `tools/registry/labor-payroll.ts` |
| Engine mutation | Night accrues `wagesPayable`, withholds on failed review |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | wages/withheld pay persist in seams |
| Observation / alert | payroll notices name enabling tools; morale published in readiness view |
| Ledger/NAV settlement | one wages line per settlement through `pay_payroll` |
| Evidence class | source-verified (no runtime probe) |

## Findings

FOR-01 (wage-hold consequence only). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: foreman with accrued wages and no failed review settles once at Night.
- Negative: late payroll raises resignation risk; failed critical review withholds pay until owner `verify_task`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
