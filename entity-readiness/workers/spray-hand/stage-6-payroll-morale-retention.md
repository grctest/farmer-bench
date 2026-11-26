# Stage 6 — Payroll, morale and retention

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `pay_payroll` `src/farmbench/tools/registry/labor-payroll.ts:18-23` (schema `amountCents/amount_cents`); `hire_worker`/`fire_worker` `src/farmbench/tools/registry/labor.ts:94-100,684-690`; `bonus_worker`/`raise_worker` via `assign_task`/labor tools | Pay, hire and fire exposed | source-verified |
| Registration / availability predicate | `hire_worker.available = externalLaborAllowed` `labor.ts:98`; `pay_payroll` ungated | No hidden prerequisites | source-verified |
| Handler | `pay_payroll` invoke `labor-payroll.ts:24-159`; `fire_worker` `:690-722` | Partial payment allowed, bounded by `wagesPayable` | source-verified |
| Engine mutation | `updateWorkerDay` `src/farmbench/engine/labor.ts:82-102` (regular + 1.5× overtime, fatigue +5/h over 8h); `settleWorkerPay` `:125-167` (zero accrued, move to payable, withhold on failed review); `createLaborSystem` morale/quit/injury block `src/farmbench/engine/labor-system.ts:708-886` | Wages, morale, injuries and quits mutate real state | source-verified |
| Scheduler / Night caller | `createLaborSystem` `labor-system.ts:623-1096`; Night settlement `:920-990`; `rollWorkerReliabilityNight`/`advanceWorkerPerformanceNight` called in `runNightDomainPasses` `:592-593` | Night is the sole wage-settlement point | source-verified |
| Persisted state + invariants | `labour.wagesPayableCents`, `payrollDueDay`, `payrollOverdueDays` `labor.ts:58-72`; `lastSettledPayCents`, `withheldPayCents` `:50-55`; duplicate worker id check `labor.ts:338-342` | Payroll history and identity persist | source-verified |
| Observation / alert | `PAYROLL_NOW` notice `labor-system.ts:993-1005`; `readiness.crew[].payAccruedCents/payrollOverdueDays/morale/performance` `observe.ts:732-752` | Unpaid bill and morale visible | source-verified |
| Ledger / NAV settlement | `postLedgerEntry(labor / cash)` `labor-payroll.ts:89-105`; comp premium `:106-123`; `workersCompClaimCents` `labor-system.ts:925-963` | Wages post exactly once at payment; premium separate; no NAV worker asset | source-verified |

## Full trace

- **Public tool/action + schema.** `pay_payroll(amountCents?)`, `hire_worker(...)`, `fire_worker(workerId)`, `assign_task` for chore pay, `train_worker` for +0.1 skill.
- **Registration/availability.** `hire_worker` available only when external labour allowed; no duplicate registrations.
- **Handler.** `pay_payroll` rejects no-wage-bill, over-payment and insufficient cash; posts balanced `labor`/`cash` plus a distinct insurance premium line; reduces `wagesPayableCents`.
- **Engine mutation.** Night `updateWorkerDay` accrues pay and fatigue; `jobSatisfaction` + wage floor/housing pressure drive morale (`:741-761`); morale ≤15 rolls `resignationRisk` → employed=false with `WORKER_QUIT` notice (`:817-846`); injury reduces injury days and blocks work (`:727-735`).
- **Scheduler/Night caller.** `createLaborSystem` runs each tick; Night does the wage snapshot, payroll aging and comp claims (`:920-990`). Payroll fine is quoted at Night but posted only by finance (`labor-system.ts:991-1014`).
- **Persisted state/invariants.** Worker state and payroll counters survive ticks and year boundaries; `assertStateInvariants` checks ledger cash = `finance.cashCents`.
- **Observation/alert.** `PAYROLL_NOW`, `WORKER_QUIT`, `CRITICAL_TASK_REVIEW_FAILED` notices; readiness shows morale/performance/pay.
- **Ledger/NAV.** Every wage posting is balanced; component pay reconciles with hours + duty assignments because both flow through `payAccruedCents` → `wagesPayableCents`. Firing keeps accrued wages payable; rehiring with a new id starts a fresh worker (certs/skill not duplicated) while reusing an old id returns `DUPLICATE_WORKER`.

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Pay/hire/fire tools exposed with complete schemas |
| Reachable | Pass | No hidden prerequisites |
| Executed | Pass | Real Night settlement and pay tool |
| Effective | Pass | Morale → reliability/no-show/attrition are live consequences, not silent fields |
| Observable | Pass | Payroll/morale/performance published |
| Settled | Pass | Ledger posts once; id uniqueness enforced |
| Repeatable | Not re-probed | — |

## Stage verdict

**Fully functional** at this stage on source evidence. No spray-specific payroll defect was found. (Housing/morale pressure is a generic worker field and is not audited as home-life simulation per prompt §5.)
