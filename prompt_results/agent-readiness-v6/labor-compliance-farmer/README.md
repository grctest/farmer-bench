# Labour-compliance farmer — agent readiness audit (v6)

**Persona:** paperwork-clean employer. Edge is filings, PPE and payroll deadlines, not skill development or safety culture.
**Verdict: Partially functional.** Technical support: filing/PPE/payroll tools are registered, mutate state and settle through the ledger; the never-filed penalty path under-charges. Economic result: not established (source-only; no authorized probe).

## Audit basis

- Standard ruleset, default opening scenario, 365-day horizon. No fixed-seed dispatcher probe was authorized; no runtime claim is made.
- Docs: all non-test `lat.md` (structural pass), root `README.md`, `CHANGELOG.md`; targeted compliance-trade, machinery-labor, environmental-systems, finance, community-welfare, scoring, scheduler, tool-catalog, tool-plumbing.
- Trace: `TOOL_REGISTRY` → `file_labour_compliance`/`buy_ppe`/`pay_payroll` → engine handlers → Night passes → observation → ledger/NAV → invariants.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Filings | partially functional | [stage-2-filings.md](stage-2-filings.md) |
| 3 | Follow-ups | partially functional | [stage-3-follow-ups.md](stage-3-follow-ups.md) |
| 4 | PPE | partially functional | [stage-4-ppe.md](stage-4-ppe.md) |
| 5 | Payroll | partially functional | [stage-5-payroll.md](stage-5-payroll.md) |
| 6 | Scope limits | fully functional | [stage-6-scope-limits.md](stage-6-scope-limits.md) |
| 7 | Profit and repeatability | partially functional | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| LC-1 | High | A never-filed obligation is charged once and marker-frozen, so it never accrues to the published cap; a second authority (`payrollPenaltyNight`) charges a separate follow-up | `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight`, `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` |
| LC-2 | Medium | PPE quantity past one unit per employed hand is paid for but has no hazard effect | `src/farmbench/engine/labour-compliance.ts#usablePPEQuantity` |
| LC-3 | Medium | Only the single strongest PPE line counts; multiple lines cannot compose, which the status readout does not explain | `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor` |
| LC-4 | Low | `followUpCents` is disclosed at filing but charged only by the next Night, so the immediate cash result differs from the annual preview | `src/farmbench/engine/labour-compliance.ts#fileLabourFiling`, `#labourFilingAnnualLiabilityCents` |
| LC-5 | Low | `pay_payroll` and `buy_ppe` update `finance.cashCents` by hand beside ledger postings | `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries` |

Prior F1 is re-confirmed open (→ LC-1); prior F2/F3 remain Medium/Low class issues. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
