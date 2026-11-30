# Stage 6 — Payroll, morale and retention

Scope: verify livestock wages accrue once at the band, penalties/comp are visible, and two-phase settlement is honest. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wage band | `ROLE_WAGE_BAND.livestock='livestock'` (`labour-management.ts:139-145`), validation (`tools/registry/labor.ts:431-469`) | source-verified | 1600–2800¢ with catalog |
| Settlement | `settleWorkerPay` (`labor.ts:317-359`), Night accrual (`labor-system.ts:1053-1078`) | source-verified | payable only; cash via `pay_payroll` (LW-04) |
| Penalties/comp | `payrollPenaltyCents`, `workersCompPremiumCents` | source-verified | quoted, not posted (LW-04) |
| Morale/retention | `moraleBand`, `resignationRisk` (`crew-morale.ts`) | source-verified | fatigue/late-pay attrition |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `pay_payroll`, `set_workers_comp` |
| Registration / availability | labor-payroll registry |
| Handler | `tools/registry/labor-payroll.ts` |
| Engine mutation | Night accrues payable; withhold on failed critical review |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | morale/wage published; payroll notices named |
| Ledger/NAV settlement | one wages line per `pay_payroll`; comp claims posted at Night |
| Evidence class | source-verified (no runtime probe) |

## Findings

LW-04 (Medium), LW-01 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: one `pay_payroll` call moves payable to cash exactly once.
- Negative: second call with zero payable posts no cash change; out-of-band wage refused with catalog.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LW-01`, `LW-04`. No runtime provider or full suite was run.
