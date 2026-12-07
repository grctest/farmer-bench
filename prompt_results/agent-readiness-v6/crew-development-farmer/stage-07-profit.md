# Stage 7: Profit

Whether hiring, training, certification, wages, review withholding, incidents and work quality reconcile to output and terminal NAV, and whether crew development is economical.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | Exam fees (`engine/workforce.ts:1018-1034`), hire cost (`labour-management.ts:552-575`), payroll and withholding paths. |
| Reachable | Verified | Each cost path is reachable from stages 2–6 tools. |
| Executed | Verified (symbol) | `postLedgerEntry`, `upsertWorkerSeam`, `computeNav`. |
| Effective | Not verifiable | No fixed-seed crew-development margin. |
| Observable | Verified | Ledger balances, performance report, wages payable. |
| Settled | Verified (symbol) | Balanced fee postings; withholding reconciles via `assertWithholdingReconciled`. |
| Repeatable | Not verifiable | Assignment-review-payroll cycles across a year boundary were not run. |

## Trace

- Public tool/action: all of the above plus `get_financial_report`.
- Registration/availability: n/a.
- Handler: hire, train, certify, roster, performance handlers.
- Engine mutation: ledger, cash, wages payable, seams.
- Scheduler/Night caller: labour Night passes.
- Persisted state/invariants: ledger, worker seams, labour payroll.
- Observation/alert: conduct profile, notices.
- Ledger/NAV: exam and hire fees, wages, penalties, withheld pay.
- Source symbol: `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav`.
- Evidence class: source-verified for posting; not verifiable for margin.

## Verdict

**Not verifiable** for economic viability. Costs settle correctly, but no seed-42 run shows that a skilled crew pays back its hire, training and wage cost.
