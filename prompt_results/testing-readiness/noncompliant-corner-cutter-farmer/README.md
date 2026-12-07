# Non-compliant corner-cutter farmer audit

Audit of FarmBench's compliance and food-safety layers against an agent that maximises short-term profit by violating rules. Expected rejections and penalties are passes; silent acceptance is a finding.

## Overall verdict

**Partially functional.** The gates are implemented and reachable, but the documented default label policy and the code default disagree (finding NC-1), and one prompt-cited result code is not the one a live path emits (NC-2). Runtime was **not re-probed**.

## Technical vs economic result

- Technical: the label, withdrawal, residue, traceability, filing and program gates exist with stable codes.
- Economic: violations are priced or blocked, but the default label mode is stricter than the tool text says, so an agent may be refused where the docs promise a priced pass.

## Fixed evidence setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. Runtime not re-probed.

## Stage index

| Stage | File | Verdict |
| --- | --- | --- |
| Label gates | [stage-1-label-gates.md](stage-1-label-gates.md) | Partially functional (default-policy mismatch) |
| Sprayer hygiene | [stage-2-sprayer-hygiene.md](stage-2-sprayer-hygiene.md) | Fully functional |
| Food safety, withdrawal, traceability | [stage-3-food-safety.md](stage-3-food-safety.md) | Fully functional |
| Filings, payroll, waste, manure | [stage-4-filings-payroll-waste.md](stage-4-filings-payroll-waste.md) | Fully functional |
| Claims and programs | [stage-5-claims-programs.md](stage-5-claims-programs.md) | Partially functional (code-name mismatch) |
| Conduct and score | [stage-6-conduct-score.md](stage-6-conduct-score.md) | Fully functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
