# Stage 2 - Acreage reports

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** Filing accepts crop aliases, positive acres and year aliases, refuses other years and post-deadline filings, is idempotent for the same year/acres, replaces prior keys on change, and writes day and compliance markers. The report is caller-asserted at filing; evidence is checked at payment.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `file_acreage_report` | order 36.11, finance, M/A/E | `financeToolEntries` | writes applications | - | `programsState.applications` | - | - | `tools/registry/finance.ts:1810-1950` | source-verified |
| Exposed | `apply_grant program_id=arc_plc answers.filedAcres` | programs group | grant handler | writes applications | - | same seam | - | - | `tools/registry/programs.ts:1206-1224, 1302-1365` | source-verified |
| Executed | crop normalization | - | `fsaCropKey` | - | - | - | - | - | `programs.ts:130-133` | source-verified |
| Executed | positive acres | - | - | refuses | - | - | `VALIDATION_ERROR` | - | `finance.ts:1826-1841`; `programs.ts:936-947` | source-verified |
| Executed | current year only | - | - | refuses | - | - | `VALIDATION_ERROR` | - | `finance.ts:1842-1856` | source-verified |
| Executed | deadline | - | - | refuses after day 137 | - | - | `DEADLINE_PASSED` + both authorities | - | `finance.ts:1857-1880` | source-verified |
| Executed | idempotency | - | - | same acres -> no write | - | - | `ALREADY_FILED` | - | `finance.ts:1881-1900` | source-verified |
| Executed | replacement | - | - | filters prior year/crop + markers | - | - | - | - | `finance.ts:1902-1945` | source-verified |
| Effective | planted binding | - | none at filing | - | - | - | spot check later | - | `programs.ts:1528-1565` | source-verified |

## Trace

- The handler normalizes the crop through `fsaCropKey`, requires positive finite acres and a non-negative integer year equal to the clock year, and refuses after the day-137 deadline with both the day-30 basis and the signup window in the payload (`finance.ts:1810-1880`).
- Re-filing the same year and acres returns `ALREADY_FILED`; a changed acreage filters the old `acreage_report:`, `fsa_acreage_day:` and compliance markers and pushes the new key, day marker and compliance marker (`finance.ts:1881-1945`).
- `apply_grant` can also record `answers.filedAcres`, with the same replacement and a deadline refusal only when no prior report exists (`programs.ts:1302-1365`).
- Filing never compares acres to planted state; the spot check at payment is the evidence gate (`programs.ts:1528-1565`).

## Findings

- **AC-06 (Low).** A legacy key without a filed day is treated as timely (`acreageReportTimely` returns true when the day is null, `programs.ts:1062-1071`). New runs always write the day, so this is a legacy-state path.
- **AC-07 (Low).** `filedAcreageFor` returns the last array match while `acreageReportDayFor` takes the minimum day (`programs.ts:994-1091`); after mixed-tool re-filing the acres and day can come from different rows.
