# Stage 6 — Payroll, morale and retention

**Stage verdict: Partially functional.** Wage accrual, once-only night settlement, payroll deadline penalty, workers-comp premium and morale/resignation risk are all live and settle real cash. The field wage band is not enforced (`FW-01`), the market wage ask is ignored (`FW-05`), and the ramp's higher per-unit cost is only visible on chores, not work orders (`FW-03`).

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `pay_payroll`, `set_workers_comp`, `pay_bonus`, `train_worker` registered once (source-verified) |
| Reachable | PASS | Payroll requires positive wages payable and cash; comp requires employed hand (source-verified) |
| Executed | PASS | Balanced ledger postings; penalty night pass (source-verified) |
| Effective | PARTIAL | Wages/premium/penalty real, but band and market ask not binding (source-verified) |
| Observable + recoverable | PASS | `get_upcoming_obligations`, cash-flow view, `reviewWithheldCents` echo (source-verified) |
| Settled + durable | PASS | `payAccruedCents` zeroed once at Night; `wagesPayableCents` reduced by payments; penalty double-post guard (source-verified) |
| Repeatable + economical | FAIL | Per-hour cost is caller-controlled within 1500–3200 regardless of role (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `updateWorkerDay` pays regular hours + 1.5× overtime | `src/farmbench/engine/labor.ts:86-101` | source-verified |
| Chore pay uses effective hours (incl. ×1.25/×1.5) + 1.5× overtime | `src/farmbench/engine/task-assignments.ts:799-803` | source-verified |
| `settleWorkerPay` zero accrued once and withholds on failed review | `src/farmbench/engine/labor.ts:125-167` | source-verified |
| Night adds settled amount to wages payable | `src/farmbench/engine/labor-system.ts:865-869` | source-verified |
| `pay_payroll` posts wages + comp premium, caller amount capped at payable | `src/farmbench/tools/registry/labor-payroll.ts:24-170` | source-verified |
| `workersCompPremiumCents` rate and covered-share basis | `src/farmbench/engine/labour-management.ts:746-752`; `src/farmbench/tools/registry/labor-payroll.ts:71-80` | source-verified |
| `payrollPenaltyCents` compounding; night pass stamps assessed total | `src/farmbench/engine/labour-management.ts:731-744`; `src/farmbench/engine/finance/payroll-night.ts:101` | source-verified |
| `moraleBand` and `resignationRisk` live | `src/farmbench/engine/crew-morale.ts:3-15` | source-verified |
| Morale drifts to satisfaction and quits at floor | `src/farmbench/engine/labor-system.ts:741-761`, `:817-846` | source-verified |
| Hire-market wage ask not used at hire | `src/farmbench/tools/registry/labor.ts:170-174`, `:550-573` | source-verified |
| Design expects field band and onboarding inefficiency cost | `plan-prompt/workers-04-field-worker.md:3,56`; `lat.md/finance-night.md:13-17` | committed-artifact |

## Full trace

- **Public tool / action + exact schema.** `pay_payroll` (domain `labor`, action `pay`, phase `M/A/E`) at `src/farmbench/tools/registry/labor-payroll.ts:14-24`; generated schema admits `amountCents`/`amount_cents`; `set_workers_comp` at `:173-231` admits `covered`/`workersComp`/`workers_comp`/`workersCompCovered`.
- **Registration / availability predicate.** `laborPayrollToolEntries` spread once at `src/farmbench/tools/registry.ts:171`; uniqueness asserted at `:431-441`.
- **Handler.** `pay_payroll.invoke` at `src/farmbench/tools/registry/labor-payroll.ts:24-170`: validates payable amount, computes covered share from `lastSettledPayCents ?? payAccruedCents`, posts two balanced entries, reduces `wagesPayableCents`.
- **Engine mutation.** `updateWorkerDay` (`src/farmbench/engine/labor.ts:82-102`), `settleWorkerPay` (`:125-167`), `failedReviewWithholdingCents` (`:169-188`), `jobSatisfaction`/`resignationRisk` (`src/farmbench/engine/labour-management.ts:55-73`, `src/farmbench/engine/crew-morale.ts:12-15`); night pay/quit branch (`src/farmbench/engine/labor-system.ts:708-886`).
- **Scheduler / Night caller.** Finance system composes payroll penalty night (`src/farmbench/engine/finance-system.ts`; `src/farmbench/engine/finance/payroll-night.ts:101`); labor night settles wages (`src/farmbench/engine/labor-system.ts:865`).
- **Persisted state + invariants.** `LabourState.wagesPayableCents/payrollDueDay/payrollOverdueDays/payrollPenaltyAssessedCents` persist (`src/farmbench/engine/labor.ts:58-72`); ledger balance invariant at `src/farmbench/engine/state/invariants.ts:94` (committed-artifact `lat.md/finance.md:7-11`); penalty assessed stamp prevents double posting (source-verified).
- **Observation / alert.** `crewPayRampProjection` exposes pay/overdue/ramp (`src/farmbench/engine/observe-alerts.ts:1487-1492`); `get_upcoming_obligations` includes wages payable (committed-artifact `lat.md/finance.md:31-35`); `CRITICAL_TASK_REVIEW_FAILED` notice names `verify_task` (`src/farmbench/engine/labor-system.ts:870-884`).
- **Ledger / NAV settlement.** Wages debit `labor` / credit `cash`; comp premium debit `insurance` / credit `cash` (`src/farmbench/tools/registry/labor-payroll.ts:89-124`); penalty posted by `payrollPenaltyNight`; NAV reflects cash once (committed-artifact `lat.md/scoring.md:7-11`).
- **Exact source symbols.** `settleWorkerPay`, `updateWorkerDay`, `pay_payroll.invoke`, `payrollPenaltyCents`, `payrollPenaltyNight`, `workersCompPremiumCents`, `moraleBand`, `resignationRisk`, `jobSatisfaction`, `CREW_MORALE`.
- **Evidence class.** Engine/tool claims **source-verified**; design lines **committed-artifact**. No runtime probe.

## Consequence

The settlement mechanics are sound and single-posting. Economically, however, a field worker's hourly cost can exceed the advertised band ceiling, and the seeded market wage signal never reaches payroll. A ramp-driven per-unit cost premium is only charged on `assign_task` chores, so a crop-work-order-only field strategy sees no onboarding inefficiency. See `FW-01`, `FW-03`, `FW-05`.
