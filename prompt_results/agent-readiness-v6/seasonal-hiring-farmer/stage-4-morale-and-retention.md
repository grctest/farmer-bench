# Stage 4 — Morale and retention

**Verdict: fully functional.** Fatigue, hours, late pay, morale band, resignation risk and Night quit rolls are persisted and observable, and accrued wages stay payable on a quit.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_worker_performance`, `set_worker_schedule`, observation alerts | source-verified |
| Reachable | pass | employed workers only | source-verified |
| Executed | pass | `updateWorkerDay` accrues pay and fatigue (`labor.ts:171`); Night quit roll at `labor-system.ts:891` | source-verified |
| Effective | pass | `moraleBand` (`crew-morale.ts:6`) and `resignationRisk` (13, fatigue/100 + 0.25 when pay late) drive the quit draw; firing keeps the final paycheck payable | source-verified |
| Observable | pass | performance report exposes band and risk; alerts name enabling tools | source-verified |
| Settled/durable | pass | quit/fire leaves `wagesPayableCents` and worker accrual for settlement; no double charge | source-verified |

## Trace

- Engine: `updateWorkerDay` (`labor.ts:171`), `settleWorkerPay` (391), `moraleBand`/`resignationRisk` (`crew-morale.ts`), Night roll (`labor-system.ts:891`).
- Persisted state: `fatigue`, `payAccruedCents`, `morale`, `employed`, `withheldPayCents`.
- Observation: `workerPerformanceReport` (`worker-performance.ts:374-392`).
- Ledger/NAV: accrued wages are a liability until paid.
- Symbols: `resignationRisk`, `moraleBand`.

## Notes

Timely hiring and payroll do change retention: the quit roll consumes the risk derived from fatigue and pay lateness, and a departure leaves the wage bill payable.
