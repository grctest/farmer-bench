# 98 Stage 6 — Payroll and compliance

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `pay_payroll` (single debit seam, lat `machinery-labor.md` Labor), `file_labour_compliance`, `set_workers_comp` |
| Reachable | Pass | Payroll settles accrued wages → `wagesPayableCents` at Night; `pay_payroll` is the only cash debit and a second call cannot re-move cash (lat `machinery-labor.md:45`) |
| Executed | Pass | `payrollPenaltyCents` compounds `(1+rate)^days − 1` (`labour-management.ts:776+`); `advanceLabourComplianceNight` charges the bounded once-per-year follow-up; filing deadlines d60/d90/d120 (`labour-compliance.ts`, lat `compliance-trade.md:79`) |
| Effective | Pass (generic) | Late payroll feeds `resignationRisk` quits (stage 4); workers' comp prices premium + scheduled claims, covered hands cost only the deductible (`workersCompPremiumCents`/`workersCompFarmCostCents`, `labour-management.ts:792,831+`); seam flag set at hire (`registry/labor.ts:588-601`) |
| Observable | Pass | Deadline alerts via compliance Night pass; `get_labour_compliance_status` exposes PPE/factor |
| Settled/durable | Pass | Balanced postings; penalties incremental (cumulative minus assessed) so no double-post |
| Repeatable | Pass | Second payroll after a second accrual cycle settles normally |

Persona gap (not a stage failure): nothing ties payroll/compliance state to florist commitments — a farm can be fully payroll-compliant while missing every delivery window (stage 7). No stage-6 finding.
