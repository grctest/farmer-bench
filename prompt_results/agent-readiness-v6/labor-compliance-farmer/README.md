# Labour-compliance farmer - agent-readiness audit

Persona: a paperwork-clean employer whose edge is filings and protection - wage-record and guest-worker deadlines, PPE stock, payroll inside deadline, zero employment penalties.

- Ruleset: `realism_v1`; horizon 365 days / 1,460 ticks; opening scenario canonical `standard` (10,000,000 cents cash, one layer herd, no hired hands at opening).
- Seed: none fixed - no runtime probe was run. Claims are **source-verified** unless marked; runtime **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: the filing tool, PPE purchase, status readout and payroll settle are registered and mutate real state. The penalty model is the weak point: an unfiled filing is charged a small one-time amount instead of accruing toward its published cap (LC-1), and the two Night authorities disagree on the amount depending on whether an unrelated labour-compliance seam exists (LC-2).
- Economic viability: **not established** - no fixed-seed 365-day run. Source arithmetic: the three filing caps total 155,000 cents, PPE lines cost 900-12,000 cents, and the payroll deadline only matters once hands are hired, so a penalty-free season is cheaply achievable; whether the farm turns a profit is outside this lens.

## Document index

| Document | Stage |
| --- | --- |
| `01-orientation.md` | 1 Orientation |
| `02-filings.md` | 2 Filings |
| `03-follow-ups.md` | 3 Follow-ups |
| `04-ppe.md` | 4 PPE |
| `05-payroll.md` | 5 Payroll |
| `06-scope-limits.md` | 6 Scope limits |
| `07-profit-and-repeatability.md` | 7 Profit and repeatability |
| `findings-and-fixes.md` | all |
| `verification.md` | all |

## Re-audit guard

- F1 (High, prior: an unfiled filing charged twice by `advanceLabourComplianceNight` and `payrollPenaltyNight` with different dedup markers) - **not reproduced as worded**: both passes now read and write the same marker `labour_filing_unfiled:<year>:<filingId>` in `programsState.applications` (`labour-compliance.ts#advanceLabourComplianceNight`, `finance/payroll-night.ts#payrollPenaltyNight`), and the labour system runs before finance, so the second pass skips. Two related defects remain and are reported fresh: LC-1 (no accrual toward the cap) and LC-2 (amount depends on seam presence / the Night charge is not credited at filing).
- F2/F3 (Medium/Low, prior) - the prompt does not preserve their text; the current source was re-checked for the adjacent risks (cash authority, id uniqueness, rejection rollback) and the surviving issues are recorded as LC-3/LC-4.
