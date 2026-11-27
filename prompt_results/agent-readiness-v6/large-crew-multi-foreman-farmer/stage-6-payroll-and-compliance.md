# Stage 6 — Payroll and compliance (large crew)

**Stage verdict:** Partially functional.

**Scope:** `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, `get_labour_compliance_status`; accrued wages, review withholding, comp premiums/claims, seven-day deadlines, late penalties, PPE effects and once-per-year follow-up charges.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor-payroll.ts`, `src/farmbench/tools/registry/compliance.ts:802` | source-verified | Payroll/compliance tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Cash gate. |
| Handler | `src/farmbench/tools/registry/compliance.ts:528-569` (`file_labour_compliance`) | source-verified | Charges `filingPenaltyCents` on filing. |
| Engine mutation | `src/farmbench/engine/labor.ts#settleWorkerPay` (125), `src/farmbench/engine/labour-management.ts#payrollPenaltyCents` (732), `#workersCompClaimCents` (760), `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` | source-verified | Wages/penalties/claims. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#createLaborSystem` | source-verified | Payroll night pass. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState` | source-verified | Duty/filing bounds. |
| Observation | `src/farmbench/tools/registry/compliance.ts:866-867` | source-verified | Filing/PPE status reads. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Wages/penalties post once. |

## Positive path

Payroll settles accrued wages and comp premiums to distinct accounts; late filings produce a penalty and reputation hit when filed.

## Negative / guard path

`file_labour_compliance` returns OK with `penaltyCents: 0` when the filing is not already late (`compliance.ts:533-534`), and no Night pass charges a never-filed obligation in current source. A correct agent that simply never files avoids the modeled compliance cost.

## Findings

- CRE-02 (High): never-filed obligation draws no penalty — [findings-and-fixes.md](findings-and-fixes.md).
