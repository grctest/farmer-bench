# Stage 6 — Payroll and unpriced labour

Owner labour is unpriced everywhere and never becomes a wage expense; hired wages settle once through the Night payroll path and `pay_payroll`. The owner skip lives in the Night caller, not in `settleWorkerPay` itself.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Zero rate | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (`labor.ts:479`); `ownerLaborCostCents` returns 0 (`619-624`); `ownerWorkOutcome` cost 0 (`627-635`) | source-verified |
| Night owner branch | `labor-system.ts:709-720`: returns the owner with `payAccruedCents: 0`, `lastSettledPayCents = ownerLaborCostCents(...) = 0` before any wage code | source-verified |
| Hired settlement | `settleWorkerPay` (`labor.ts:364-406`) called only at Night (`labor-system.ts:975-990`); `wagesPayableCents` accumulates the released amount | source-verified |
| Payroll payment | `pay_payroll` tool (`tools/registry/labor-payroll.ts:19`), late-fee ledger posting owned by finance (`labor-system.ts:1080-1125`) | source-verified |
| No owner check in settlement | `settleWorkerPay` has no `W-owner` condition (`labor.ts:364-406`) | source-verified |
| Owner-only farm | `labor-system.ts:638-659` returns before all wage paths when `state.labour` is undefined | source-verified |
| Off-farm income | `record_ancillary_income` (`tools/registry/finance.ts:2633-2640`) posts wage/custom-work income with the `ancillaryDominanceGuard` and owner-hour caps (`engine/ancillary-income.ts`) | source-verified |

## Trace

- Public action: `pay_payroll`, `record_ancillary_income`, any owner work order.
- Handler: `labor-payroll.ts:19-200`; `finance.ts:2633`.
- Engine mutation: `wagesPayableCents`, ledger; owner `payAccruedCents` forced to 0.
- Scheduler/Night: labour Night pass (`labor-system.ts:697-1170`).
- Persisted state/invariants: `LabourState.wagesPayableCents` and payroll deadline fields.
- Observation/alert: `PAYROLL_NOW` notice, payroll counters, owner hours readout.
- Ledger/NAV: no owner wage; hired wages debit cash via payroll.
- Evidence: source-verified.

## Findings

- **OWN-06 (Low):** `settleWorkerPay` does not itself skip the owner (`labor.ts:364-406`); the guarantee is the Night loop's early branch (`labor-system.ts:709-720`) plus the org invariant that forbids a `W-owner` worker record. A future caller could settle an owner-shaped record. The owner is also invisible to withholding (`failedReviewWithholdingCents`).

## Verdict

**Fully functional** for the observable behaviour: owner hours are visible and no owner wage is posted; hired wages post once. OWN-06 is a defense-in-depth Low.
