# Labour-compliance farmer — audit (prompt 83)

Source-only audit of the paperwork-clean employer loop over 365 days.
Runtime was **not re-probed**; claims are labelled.

## Verdict

- **Overall: Partially functional**
- **Technical support: Partial** — filings, PPE, payroll, and both Night
  passes are live with callers, but the unfiled-filing charge has two
  asymmetric dedup authorities whose interaction depends on whether the
  optional `labourCompliance` seam exists (F1, High), the late-filing
  follow-up remainder is mis-subtracted (F2, Medium), and PPE quantity has
  no effect beyond presence (F3, Medium).
- **Economic viability: Not verifiable** from this audit (no persona run;
  `README.md` reference results are generic-driver **committed-artifact**
  evidence, seeds 1–3 unprofitable, not this persona).

## Index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | Partial |
| 2 | [02-filings.md](02-filings.md) | Partial |
| 3 | [03-follow-ups.md](03-follow-ups.md) | Partial |
| 4 | [04-ppe.md](04-ppe.md) | Partial |
| 5 | [05-payroll.md](05-payroll.md) | Functional (source-level) |
| 6 | [06-scope-limits.md](06-scope-limits.md) | Functional (source-level) |
| 7 | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Not verifiable (runtime) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) ·
Method/symbol checks: [verification.md](verification.md)

## Note on prompt leads

Prompt §"Current implementation notes" says F1 is charged twice "using
different dedup markers". Current source uses the **same** marker string in
both Night paths (`labour_filing_unfiled:<year>:<id>`); the surviving defect
is the obligation-record/gate asymmetry documented as F1 here. The prompt's
description is therefore partially outdated — findings were re-derived at
current owners.
