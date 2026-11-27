# Findings and fixes — Livestock worker

Evidence classes: every finding is **source-verified** unless marked otherwise. No runtime probe was executed; nothing here is claimed as runtime-probed.

| ID | Severity | Finding | Source evidence |
|---|---|---|---|
| LW-01 | Low | Prior per-role wage-band caveat: band enforced only when `context.catalog` present. | `tools/registry/labor.ts:429` |
| LW-02 | Medium | Specialties live on `workerSeams`, not `WorkerState`; docs saying 'persists on WorkerState' are drift. | `workforce.ts:930-950` |
| LW-03 | High | Night −12 recovery is conditional and night-work exposure adds +5 per chore; a working/overtime livestock hand may never recover. | `labor-system.ts:1015-1025` |
| LW-04 | Medium | Night settles wages to `wagesPayableCents`; cash moves only via `pay_payroll`, and penalty/premium are quoted not posted. | `labor-system.ts:1052,1193` |
| LW-05 | Low | `labor-management.ts` (American) does not exist; British module is the live authority. | `engine/labour-management.ts:22` |
| LW-06 | High | No fixed-seed 365-day run authorized; season support and profitability are not runtime-probed. | `source-only` |

## Fix proposals and regression scenarios

- **LW-01** — Fix: Update doc; require catalog in dispatcher context. Positive regression: Hire livestock at 2800¢ succeeds. Negative regression: 2801¢ returns WAGE_OUT_OF_BAND.
- **LW-02** — Fix: Correct doc to cite `workerSeams.specialty`. Positive regression: `manage_workforce` specialty writes seam. Negative regression: No `specialty` key appears on WorkerState.
- **LW-03** — Fix: Apply recovery unconditionally to surviving hands; keep exposure as additive debit. Positive regression: An 11h hand sheds 12 fatigue at Night. Negative regression: An injured hand does not recover into availability.
- **LW-04** — Fix: Document two-phase settlement. Positive regression: `pay_payroll` debits cash once. Negative regression: A second call with zero payable posts nothing.
- **LW-05** — Fix: Update stale citations. Positive regression: British module exports hireWorker. Negative regression: No American-spelling module resolves.
- **LW-06** — Fix: Obtain authorization for a fixed-seed probe. Positive regression: Seeded run reaches terminal state. Negative regression: Guard paths fail without harness fault.
