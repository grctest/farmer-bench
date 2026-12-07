# Gate 7 — Recoverable at real cost

**Verdict: Fully functional (source-verified).**

Chores, service, repair, re-test and disposal are reachable, priced once and bounded; history remains.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `husbandry_task`, `calibrate_equipment`, `schedule_maintenance`, `pay_payroll` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `care.ts#recordCareTask`, `calibration.ts#calibrationOverdue` cleared by kind |
| Scheduler / Night caller | Night tick |
| Persisted state | care stamps, `calibrationDays`, machine condition |
| Observation / alert | `namedDeadlines` |
| Recovery action | the paid routine |
| Buyer / disposal gate | `livestockSaleGate` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/care.ts#careTaskClaimedThisDay` |
| Evidence class | source-verified |

## Notes
- Recovery is bounded: same-day repeat grants no second health credit (`care.ts:538,589`).
- Calibration is per-kind (`CALIBRATION_KINDS`, `calibration.ts:47-60`) and consuming it clears only that debit.
- Repairing a machine does not rewind service hours/odometer; the wear debt survives, which is the
  intended residual-damage behaviour.
