# Acreage-report and spot-check farmer — agent-readiness audit (v6 re-run)

**Prompt:** `prompts/scenario-prompts/91-acreage-report-spot-check-farmer.md`
**Strategy under test:** a program-paperwork filer whose edge is clean FSA ground — file acreage reports keyed to planted history, survive the day-215 tolerance spot check, close program documents, respect stacking, and hold eligibility to payment day.
**Audit mode:** source-first, current `src/farmbench` and the required `lat.md/` docs. No `bun test`, no check chain, no live model provider, no fixed-seed dispatcher probe (operator authorization not given). **Runtime behavior was not re-probed.**

## Evidence conventions

- **source-verified** — derived by reading current source/docs. Static schema surfaces were inspected with `exportToolSchemas()`/`providerVisibleTools()` (module import only; no state mutation, no dispatch, no provider call) and cross-checked line-by-line against `registry.ts`; this is still source-verification, not a runtime probe.
- **committed-artifact** — none used as evidence.
- **runtime-probed** — none in this audit.
- **historical** — prior reports/prompt notes consulted only as leads; they establish no current status.

**Recorded reference parameters for all source evidence:** seed `1` (illustrative fixed seed), ruleset `standard`, opening scenario `buildStartingState({}, …)` canonical opening (`scenario.ts:540`), horizon `365` days (`core/calendar.ts:6`, `season/manager.ts:9`). No profitability is claimed for this persona or seed.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The engine loop is live end-to-end (`file_acreage_report` → `acreage_report:` markers → `fsaEligibilityForState`/`acreageSpotCheck`/`fsaDocumentClosureReady` → `postFsaArcPlc` in Night → balanced cash posting → notices/NAV), but the public surface has one critical schema gap (ACR-01), one High deadline-authority contradiction (ACR-02), one High no-recovery gap (ACR-03), plus two Medium and two Low findings.
- **Economic viability: Not verifiable.** Source-only; no fixed-seed 365-day dispatcher run. Neither generic reference profitability nor seed 1 establishes this persona's profitability. The day-215 cash posting, sequestration and receivable quote are source-verified mechanics, not realized economics.

## Stage verdicts and documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional (ACR-02) | [01-orientation.md](01-orientation.md) |
| 2 | Acreage reports | Not functional at public schema; engine functional (ACR-01) | [02-acreage-reports.md](02-acreage-reports.md) |
| 3 | Spot checks | Partially functional (ACR-03, ACR-07) | [03-spot-checks.md](03-spot-checks.md) |
| 4 | Document closure | Partially functional (ACR-04) | [04-document-closure.md](04-document-closure.md) |
| 5 | Stacking | Fully functional | [05-stacking.md](05-stacking.md) |
| 6 | Receivables | Partially functional (ACR-05) | [06-receivables.md](06-receivables.md) |
| 7 | Profit / repeatability | Partially functional / economic result not verifiable (ACR-06) | [07-profit.md](07-profit.md) |

## Findings summary

| ID | Severity | One-line finding | Stages |
|---|---|---|---|
| ACR-01 | **Critical** | `file_acreage_report`'s exported provider schema drops `filedAcres`, `acres` and `filed_acres`, so the only pre-deadline direct filing path cannot be expressed through the public tool surface | 2, 7 |
| ACR-02 | **High** | Two FSA election-deadline authorities are published (day-30 basis and day-345 signup end); a signup-window election targets the next crop year and cannot pay inside the 365-day horizon | 1, 2, 7 |
| ACR-03 | **High** | A failed day-215 spot check has no corrective path: re-filing is deadline-closed after day 137 and the failure notice names the read-only `get_fsa_payment` | 3, 7 |
| ACR-04 | **Medium** | `close_program_documents` accepts `references` in the handler but the exported schema omits it, so advertised transitive closure is unreachable | 4 |
| ACR-05 | **Medium** | The published 10% FSA receivable haircut is quote-only; no pending FSA receivable is posted and NAV reads receivables at par | 6, 7 |
| ACR-06 | **Low** | Program-state invariants check only string uniqueness; no program-specific validation of acreage-report, `fsa_paid:` or closure markers | 7 |
| ACR-07 | **Low** | The 5% spot tolerance is compared after rounding variance to two decimals, admitting slightly over-5% filings | 3 |

Full evidence, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Method, limits and symbol-level claims: [verification.md](verification.md).

## Resolved since prior audit

The target folder did not exist before this run; no prior report was present in the workspace. The prompt's post-remediation notes were treated as historical leads and re-derived from current source:

- **A-03 (partial mitigation confirmed, still open as a limited capability):** `get_fsa_payment` now returns `acreageSpotCheck` from `fsaPaymentReadout` (`finance.ts:1898`; `fsa.ts:113-120, 144, 147-149`), and `fsaElectionDayFor` exists (`programs.ts:146-185`). Not re-reported as open.
- **A-01 (confirmed still open):** re-derived at its current owners as ACR-02.
- No dated audit line numbers were trusted; the current `src/farmbench` symbol owners were used throughout.
