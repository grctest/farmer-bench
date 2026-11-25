# Labour-compliance farmer — agent readiness v6

## Overall verdict

**Partially functional.** Filings, bounded follow-ups, PPE purchasing and payroll are live and settle real cash; PPE quantity has no effect beyond presence, the double lateness charge is undisclosed, and there is no compliance-linked economic benefit. Economic viability is **Not verifiable** in a source-only audit.

- **Technical support:** Partially functional. All public tools, deadlines in observation and nightly passes work; PPE/injury math and penalty disclosure are incomplete.
- **Economic viability:** Not verifiable. No fixed-seed penalty-free versus control NAV comparison was run.

## Scope

Employment filings (minimum wage, guest worker), PPE stock, payroll inside the seven-day deadline, child-labour scope limits. Out of scope: skill development, safety-culture management beyond PPE, hiring-market timing, marketing, home life and succession.

## Method and evidence

Source-only trace of prompt 83 through non-test `lat.md/` docs (`compliance-trade.md`, `machinery-labor.md`, `environmental-systems.md`, `finance.md`, `finance-night.md`, `community-welfare.md`, `scoring.md`, `scheduler.md`, `tool-catalog.md`, `tool-plumbing.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v4 material was read only after current-source analysis as a lead. No tests, check chain, CLI, scripts, probes or providers were run. Evidence labels: **source-verified** plus **historical** lead only.

## Severity counts

Critical 0 · High 1 · Medium 2 · Low 1.

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Filings | Functional | [stage-2-filings.md](stage-2-filings.md) |
| 3 | Follow-ups | Partially functional | [stage-3-follow-ups.md](stage-3-follow-ups.md) |
| 4 | PPE | Partially functional | [stage-4-ppe.md](stage-4-ppe.md) |
| 5 | Payroll | Functional | [stage-5-payroll.md](stage-5-payroll.md) |
| 6 | Scope limits | Functional | [stage-6-scope-limits.md](stage-6-scope-limits.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- LC-83-3 (High): no compliance-linked cash benefit, score bucket or profit lever; staying penalty-free cannot improve NAV from source.
- LC-83-1 (Medium): `ppeHazardFactor` takes the minimum profile factor, so buying 100 respirators is identical to buying one.
- LC-83-2 (Medium): a late filing is charged immediately and again by the annual follow-up, with no disclosure of the two charges.
- LC-83-4 (Low): `get_safety_status` has no PPE stock/factor field.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
