# Stage 6 — Payroll, morale and retention

Scope: verify operator wages from the machinery band, 1.5× overtime settled once, penalties/comp apply, wage bounds prevent manipulation. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wage band/validation | `ROLE_WAGE_BAND.operator='machinery'` (`labour-management.ts:139-145`), `WAGE_OUT_OF_BAND` (`tools/registry/labor.ts:431-469`) | source-verified | 1800–3200¢ (OPE-01) |
| Overtime settled once | `updateWorkerDay` (`labor.ts:144`), `settleWorkerPay` (`:317`), Night loop (`labor-system.ts:1055-1078`) | source-verified | all paths use catalog multiplier |
| Penalties/comp | `payrollPenaltyCents`, `workersCompPremiumCents` (`labour-management.ts`) | source-verified | late pay and premium |
| Morale/retention | `moraleBand`, `resignationRisk` (`crew-morale.ts`) | source-verified | fatigue/late-pay attrition |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `pay_payroll`, `set_workers_comp`, `pay_bonus` |
| Registration / availability | labor-payroll registry |
| Handler | `tools/registry/labor-payroll.ts` |
| Engine mutation | Night accrues payable; withhold on failed critical review |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | wage/withheld seams persist |
| Observation / alert | wage/morale/fatigue published; notices name enabling tools |
| Ledger/NAV settlement | one wages posting through `pay_payroll` |
| Evidence class | source-verified (no runtime probe) |

## Findings

OPE-01 (Low); OPE-03 resolved. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: operator at 3200¢/hr with 2 overtime hours settles once at 1.5×.
- Negative: 1500¢ or 3300¢ returns `WAGE_OUT_OF_BAND` with unchanged state.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Open finding(s) carried here: `OPE-01`. No runtime provider or full suite was run.
