# Stage 6 — Payroll, morale and retention

**Stage verdict: Partially functional.** `pay_payroll`, morale, quit and comp mechanics are live and settle through the ledger once, but wages are not tied to chores and unpaid wages are invisible to NAV.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| `settleWorkerPay` zeroes accrued pay, records `lastSettledPayCents`, withholds on failed review | `labor.ts:125-167` | source-verified |
| Night accumulates `wagesPayableCents` exactly once per hand | `labor-system.ts:858-869,1036-1050` | source-verified |
| `pay_payroll` posts wages and comp premium, caps at payable, checks cash | `tools/registry/labor-payroll.ts:24-169` | source-verified |
| `payrollPenaltyCents` compounded, posted by `payrollPenaltyNight` incrementally | `labour-management.ts:731-744`; `finance/payroll-night.ts:97-158` | source-verified |
| `workersCompPremiumCents` = 6% of covered pay, posted in `pay_payroll` | `labour-management.ts:747-752`; `labor-payroll.ts:77-123` | source-verified |
| `moraleBand`/`resignationRisk` are live and feed quit lottery | `crew-morale.ts:3-15`; `labor-system.ts:817-846` | source-verified |
| `workerAvailable` gates fatigue/injury, but wages accrue from `hoursByOperator ?? 1` | `labor.ts:191-198`; `labor-system.ts:734-740` | source-verified |
| `wagesPayableCents` absent from NAV obligations | `scoring.ts:1014-1029`; `scoring.ts:505-506` | source-verified |
| No night-duty premium exists; only >8h overtime ×1.5 | `labor.ts:81-102`; `task-assignments.ts:799-803` | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `pay_payroll` (`amountCents`/`amount_cents`) at `tools/registry/labor-payroll.ts:14-49`; `set_workers_comp` (`workerId`, `covered`) at `:173-230`; `get_worker_performance` at `labor-performance.ts:109-145`. Closed fallback schemas contain `amountCents`, `covered`, `workerId`.
2. **Registration / availability predicate.** Both registered once at `tools/registry.ts:171-172`; no state predicate; phase `M/A/E`; night mutations blocked by dispatcher (`dispatcher.ts:1014-1035`).
3. **Handler.** `pay_payroll` computes covered share from `lastSettledPayCents`, quotes premium, checks cash, posts two balanced ledger entries, reduces `wagesPayableCents` (`labor-payroll.ts:50-169`).
4. **Engine mutation.** Night `createLaborSystem` calls `updateWorkerDay` (fatigue + pay), `settleWorkerPay` (withholding), morale drift, quit draw, injury draw and comp-claim posting (`labor-system.ts:708-990`). `payrollPenaltyNight` posts incremental late fines (`finance/payroll-night.ts:97-158`).
5. **Scheduler / Night caller.** Finance Night composer owns the late-fee posting (`finance-system.ts`, `finance-night.md`); labour quotes but does not post the penalty (`labor-system.ts:991-1014`).
6. **Persisted state + invariants.** `LabourState` counters `payrollDueDay/payrollOverdueDays/payrollPenaltyAssessedCents` (`labor.ts:58-72`); ledger cash equals `finance.cashCents` at every invariant check (`invariants.ts:11`).
7. **Observation / alert.** `PAYROLL_NOW` notice names `pay_payroll` in message (`labor-system.ts:993-1005`); `upcomingObligationItems` includes wages (`finance/obligations-night.ts:77-99`); cash-flow view shows the payable wall (`finance.md:35`); no structured enablingTool mapping for `PAYROLL_NOW` (`observe-alerts.ts:1495-1547`).
8. **Ledger / NAV settlement.** Wages + premium + late fines post once, cash falls; scoring counts cash but not the unpaid wage seam (LW-05).
9. **Gate result.** Exposed ✓, Reachable ✓ (cash), Executed ✓, Effective **partial** (LW-04, LW-05, LW-07), Observable ✓, Settled ✓ for posted cash / **partial** for NAV liability, Repeatable ✓.

## Findings attached to this stage

- **LW-04 (High)** — wages decoupled from duties.
- **LW-05 (High)** — unpaid wages excluded from NAV.
- **LW-07 (Medium)** — no night premium.

Fix and regressions: `findings-and-fixes.md`.
