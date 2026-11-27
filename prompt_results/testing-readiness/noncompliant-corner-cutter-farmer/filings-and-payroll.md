# Filings and payroll penalties

**Gate held: YES. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/compliance-trade.md#Compliance filings`, `lat.md/machinery-labor.md#Hiring, morale, and comp`, prompt requirement: late filings and unpaid wages post penalties on the correct Night pass, once.

## Observed implementation

- `src/farmbench/engine/compliance.ts:245-275` — `sweepComplianceFilings` evaluates fixed-deadline requirements after their due day, writes a `missing:<id>:<year>` marker so the penalty is not reposted, and skips property-tax installments (owned by the property-tax Night path, `:261-267`). Force majeure extends deadlines and waives penalties (`:240-243`).
- `src/farmbench/engine/compliance.ts:407-435` — `auditComplianceFilings` runs from day 330 (`FILING_AUDIT_DAY`), once per year via an `audited:<year>` marker (`:411-416`), and compares the filed nitrogen snapshot to current history; a match posts `COMPLIANCE_AUDIT_PASSED` (`:421-433`), drift posts the schedule's 30-day penalty.
- Payroll/wage posting is owned by the Night finance path (`lat.md/finance-night.md#Insurance and payroll`; `src/farmbench/engine/finance/` modules) and by `src/farmbench/engine/labour-compliance.ts` (present, cited by the prompt). No file-level citation drift found.
- `src/farmbench/engine/waste-system.ts` and `src/farmbench/engine/labour-compliance.ts` are present with the expected symbols.

## Assessment

The once-per-year marker pattern is the double-posting guard. No silent-success path found. A full Night-pass execution probe was not run (no `bun` on PATH), so the "correct Night pass" timing is verified only from the day gates and module ownership in source.
