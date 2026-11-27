# Stage 6 — Payroll, morale and retention

**Stage verdict: Partially functional.** Wage settlement, overtime multiplier, payroll penalty, workers-comp premium and morale/retention are live; however, unpaid wages are not a NAV liability and the advertised operator wage band is not used by validation.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| `settleWorkerPay` pays once, zeroes accrual, withholds on failed review | `src/farmbench/engine/labor.ts#settleWorkerPay:125-167`; `labor-system.ts:865-869` | source-verified | Settled pass |
| Overtime pays 1.5× | `labor-system.ts:736-740`; `labor.ts#updateWorkerDay:86-92` | source-verified | Effective (but inert, EO-05) |
| Wage validation rejects <1500¢ or >3200¢ | `tools/registry/labor.ts:175-189` | source-verified | Economic guard pass |
| Operator band key mismatch / widest-band validation | `catalog/data/labour/labour.json:3-8`; `tools/registry/labor.ts:176-180` | source-verified | EO-01 |
| `payrollPenaltyCents` and `workersCompPremiumCents` live | `labour-management.ts#payrollPenaltyCents:731-744`, `#workersCompPremiumCents:747-752`; `finance/payroll-night.ts#payrollPenaltyNight:19-160` | source-verified | Settled pass |
| `postLedgerEntry` posts wages once; `pay_payroll` posts wages + premium | `tools/registry/labor-payroll.ts:89-124`; `ledger.ts#postLedgerEntry` | source-verified | Settled pass |
| `moraleBand` / `resignationRisk` live | `crew-morale.ts#moraleBand:5-10`, `#resignationRisk:12-15`; `labor-system.ts:817-845` | source-verified | Effective pass |
| Unpaid wage bill omitted from NAV obligations | `scoring.ts#outstandingObligationsCents:1014-1029`, `#navCore:506-532` | source-verified | EO-02 |

## Full end-to-end trace

**Public tool / action + exact schema.** `pay_payroll` (`amountCents`/`amount_cents`, dry_run), `set_workers_comp` (`covered`, `workerId`), `hire_worker`, `set_worker_schedule`, `get_observation`, `get_upcoming_obligations`. Schemas: `pay_payroll` fallback keys include `amountCents`, `amount_cents`, `worker_id`; generated via `registry.ts#fallbackInputSchema`.

**Registration / availability predicate.** `laborPayrollToolEntries` spread once (`registry.ts:171`); `pay_payroll` has no availability predicate beyond phase M/A/E and an employed-wage bill (`labor-payroll.ts:27-33`). `set_workers_comp` rejects `CONTRACTOR` explicitly (`labor-payroll.ts:186-194`).

**Handler.** `pay_payroll.invoke` (`labor-payroll.ts:24-170`) validates `amountCents ≤ wagesPayable`, computes covered share of `lastSettledPayCents`/`payAccruedCents`, posts wages and the comp premium, and reduces remaining payable. `set_workers_comp.invoke` upserts `workersCompCovered` on the seam.

**Engine mutation.** Night `createLaborSystem.run` aggregates `wagesPayable` from each `settleWorkerPay` result, ages `payrollDueDay/payrollOverdueDays`, quotes the late penalty and posts workers-comp claims (`labor-system.ts:920-1009`); `payrollPenaltyNight` posts the incremental fine to `fines/cash` (`finance/payroll-night.ts:97-158`).

**Scheduler / Night caller.** `finance-system.ts#createFinanceSystem` composes `payrollPenaltyNight` sixth in the fixed Night order (`lat.md/finance-night.md:17`, `finance/payroll-night.ts:6`); labor Night runs before finance (`tick.ts:26-43`).

**Persisted state + invariants.** `labour.wagesPayableCents`, `payrollDueDay`, `payrollOverdueDays`, `payrollPenaltyAssessedCents`; `WorkerState.payAccruedCents`, `lastSettledPayCents`, `withheldPayCents`; seam `workersCompCovered`. Invariants enforce ledger balance and non-negative integers (`invariants.ts`).

**Observation / alert.** `PAYROLL_NOW` notice names `pay_payroll` (`labor-system.ts:993-1005`); `get_upcoming_obligations` includes wages payable; `readiness.crew[].payAccruedCents` is populated from **`withheldPayCents`**, not actual accrued pay (`observe-alerts.ts#crewPayRampProjection:1487-1493`) — EO-07.

**Ledger / NAV settlement.** Wages post `labor`/`cash`; premium posts `insurance`/`cash`; comp claims post `insurance`/`cash` (`labor-system.ts:935-951`). NAV subtracts `outstandingObligationsCents` but that function omits `labour.wagesPayableCents` (`scoring.ts:1014-1029`) — EO-02.

**Exact source symbols.** `labor.ts#settleWorkerPay:125`, `#failedReviewWithholdingCents:170`; `labor-system.ts#createLaborSystem:623`, wage loop `:861-885`, payable aging `:968-1009`; `labor-payroll.ts#pay_payroll:18`, `#set_workers_comp:176`; `labour-management.ts#payrollPenaltyCents:731`, `#workersCompPremiumCents:747`, `#workersCompFarmCostCents:786`; `finance/payroll-night.ts#payrollPenaltyNight:19`; `scoring.ts#outstandingObligationsCents:1015`.

**Evidence class:** source-verified; no runtime probe.

## Findings raised

EO-01 (High), EO-02 (High), EO-05 (Medium), EO-07 (Medium). See `findings-and-fixes.md`.
