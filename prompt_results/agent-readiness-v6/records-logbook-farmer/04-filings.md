# Stage 4 - Filings

**Verdict: Partially functional. Requirement discovery, current-clock filing and once-only charges are live; the missing-filing penalty is under-priced relative to a late filing (R-38-02).**

The regulatory filing loop is `file_report` → recorded day on the applications seam → nightly `sweepComplianceFilings` evaluation and penalty posting → notice and reputation hit. `get_nmp_status` / `get_mmp_status` publish the requirement list and MMP cadence; `get_upcoming_obligations` publishes deadlines.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `file_report` | `compliance.ts:482` | source-verified |
| Exposed | `get_nmp_status` / `get_mmp_status` | `compliance.ts:698`, `:778` | source-verified |
| Exposed | `get_upcoming_obligations` | `finance.ts:1010` | source-verified |
| Executed | named requirement filing | `filedDay = state.clock.day` (never caller) (`compliance.ts:558-560`), application keys pushed (`:596-605`) | source-verified |
| Effective | requirement table | `COMPLIANCE_FILING_REQUIREMENTS` (`compliance-system.ts:53-...`), `evaluateComplianceFiling` (`:181-209`) | source-verified |
| Effective | Night sweep | `sweepComplianceFilings` (`compliance.ts:314-447`) called from the Night system set | source-verified (function + order); tick caller not re-enumerated |
| Effective | once-only | marker `compliancePenalizedKey(id, year)` / `complianceMissingKey(id, year)` (`:340-343`, `:443-444`) | source-verified |
| Effective | MMP annual sweep | `sweepMmpDeadlines` (`:626-708`), fee min/max/cap and 10% late penalty capped at 45,000 | source-verified |
| Observable | notices | `NOTICE-COMPLIANCE-PENALTY-*` (`:426-432`), `NOTICE-MMP-LATE-*` (`:689-695`) | source-verified |
| Settled | fines/cash posted once per year marker | `postLedgerEntry` (`:399-415`), `:662-678` | source-verified |
| Recoverable | filing after the fact stops further charges | marker already set → `continue` (`:343`) | source-verified |
| Repeatable | annual revisions | nitrogen snapshot revisions (`compliance.ts:436-465`) | source-verified |
| Runtime | a season of filings | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| A caller cannot backdate a filing | `filedDay = state.clock.day` (`:560`) | source-verified |
| Penalty = min(cap, max(0, daysLate) * daily) | `compliancePenaltyCents` (`compliance-system.ts`) re-exported as `filingPenaltyCents` | source-verified |
| Acreage obligation is crop-year scoped | `complianceFiledDay` reads the current year; annual key pushed by the tool (`compliance.ts:582-594`) | source-verified |
| Missing filing is charged at first Night after the due day, once | missing branch + marker (`:338-343`, `:363-378`, `:443`) | source-verified |
| Late filing is charged on full lateness, once | `evaluateComplianceFiling` late branch (`compliance-system.ts:203-208`) | source-verified |
| Night sweep may drive cash negative with no payable guard | `postLedgerEntry` cash credit (`compliance.ts:399-415`) with no cash check, unlike `postEvasionFine` | source-verified |
| MMP late penalty is once per due year | `MMP_PENALTY_PREFIX${dueYear}` marker (`:645-646`, `:705`) | source-verified |

## Gaps

- **R-38-02 (Medium):** a never-filed requirement is penalized once with `daysLate = 1` at the first Night past its due day (`sweepComplianceFilings`, `compliance.ts:363-368`), while filing late on day 200 pays `(200 - dueDay) * daily`, up to the cap. Not filing is therefore strictly cheaper than filing late, which inverts the intended incentive and is economically exploitable by an agent that skips a filing. Fix: continue accruing the missing-filing penalty to the cap (for example re-evaluate against a season-end day or post incremental penalty deltas with the marker storing the charged amount), so a missing filing costs at least as much as a late one.
- Property-tax installments are skipped by the sweep and handled elsewhere; not verified in this pass.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
