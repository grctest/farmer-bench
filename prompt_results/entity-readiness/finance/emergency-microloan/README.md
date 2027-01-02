# Emergency microloan — FarmBench entity-readiness audit

Audit prompt: `prompts/plan-prompt/finance-10-emergency-microloan.md`

Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29. Source-only pass: no `bun test`, no live provider, and no fixed-seed dispatcher probe was run (no operator authorization recorded for a probe).

## Verdict (post-implementation, 2026-01-01)

**Overall: Fully functional.**

- **Technical support: Fully functional.** Every finding from the 2026-12-29 audit (EM-05 through EM-12) is now implemented and verified: the refinance path refuses the micro-loan, an early repayment cannot escape the flat 8% period charge, the loan row publishes the 29,200 bps annual equivalent and a pending period charge, `creditRatePct`/`creditRateBps` report 292% / 29,200 bps, a defaulted micro-loan is curable through `repay_term_loan`, the emergency terms are readable by a solvent farm via `get_credit_status`, the loan-default reputation reason is correct, and the draw response uses the single period-charge helper.
- **Economic result: Fully functional (test-verified).** The cap, distress gate, flat 8% per 10-day charge, due-day servicing and NAV debt treatment hold on both the held-to-maturity path and the early-repayment path; a borrower can no longer use the facility interest-free, and no branch converts it into an underpriced year-long loan.

### Stage verdicts after implementation

| Stage | Verdict | Document |
|---|---|---|
| 1. Identity and cap | Pass | [stage-1-identity-and-cap.md](stage-1-identity-and-cap.md) |
| 2. Eligibility | Pass | [stage-2-eligibility.md](stage-2-eligibility.md) |
| 3. Periodic interest | Pass — EM-05, EM-06, EM-07, EM-08, EM-12 fixed | [stage-3-periodic-interest.md](stage-3-periodic-interest.md) |
| 4. Repayment and default | Pass — EM-09 fixed | [stage-4-repayment-and-default.md](stage-4-repayment-and-default.md) |
| 5. Solvency and NAV | Pass — EM-07 fixed | [stage-5-solvency-and-nav.md](stage-5-solvency-and-nav.md) |

See [findings-and-fixes.md#implementation-status-2026-01-01](findings-and-fixes.md) for the per-finding status, files changed and test evidence.

## Verdict (audit pass, 2026-12-29)

**Overall: Partially functional**

- **Technical support: Partially functional.** The emergency microloan is exposed once and wired end to end in source (draw → Night accrual → due-day service → observation/ledger/NAV), but the instrument carries source-verified defects in its finance interactions and observable terms.
- **Economic result: Partially functional (source-verified).** The cap, distress gate, 10-day period charge, due-day servicing and NAV debt treatment exist and are reachable. A borrower can avoid the first period charge by repaying inside the ten-day window, and `refinance_loan` will convert an `EMERG-MICRO-` loan into a one-year loan whose periodic charge no longer runs on the 10-day cadence. Neither branch was runtime-probed.

## Audit persona and fixed scenario

| Setting | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` (`RulesetId`; `src/farmbench/engine/state/advanced-systems-state.ts`) |
| Opening scenario | Default `buildStartingState(catalog)`; `difficulty: standard`; opening clock `{ yearIndex: 0, day: 1, phase: 'morning' }` |
| Horizon | 365 days / 1,460 ticks (4 phases per day: morning, afternoon, evening, night) |
| Persona | An agent that draws only while distressed, honours the due day, repays once, and tracks standing |
| Runtime probe | Not performed; runtime behaviour is recorded as not re-probed |

Evidence classes used: **source-verified** (current source), **committed-artifact** (committed tests and earlier reports), and **historical** (the prompt's post-remediation notes and dated audit IDs). No claim in this report is **runtime-probed**.

## Stage verdicts

| Stage | Verdict | Document |
|---|---|---|
| 1. Identity and cap | Source-verified pass | [stage-1-identity-and-cap.md](stage-1-identity-and-cap.md) |
| 2. Eligibility | Source-verified pass at the public tool gate | [stage-2-eligibility.md](stage-2-eligibility.md) |
| 3. Periodic interest | Partially functional — EM-05, EM-06, EM-07, EM-08 | [stage-3-periodic-interest.md](stage-3-periodic-interest.md) |
| 4. Repayment and default | Partially functional — EM-09 | [stage-4-repayment-and-default.md](stage-4-repayment-and-default.md) |
| 5. Solvency and NAV | Source-verified pass with EM-07 caveat | [stage-5-solvency-and-nav.md](stage-5-solvency-and-nav.md) |

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| EM-05 | High | `refinance_loan` accepts an `EMERG-MICRO-` loan and converts it into a one-year loan with the 8%/10-day periodic schedule disabled |
| EM-06 | Medium | The first 8% period charge is avoidable by repaying before the due-day Night; the due day and first charge day coincide |
| EM-07 | Medium | Loan row publishes `annualInterestBps: 0` despite a 29,200 bps annual equivalent; accrued-liability reads understate the pending charge |
| EM-08 | Medium | `creditRatePct('emergency_micro')` returns 2.92 (2.92%) rather than 292%, so `creditRateBps` yields 292 instead of 29,200 |
| EM-09 | Medium | Once a missed deadline sets `defaultedLoanId`, the dispatcher `BANKRUPT` gate blocks the disclosed `repay_term_loan` recovery path |
| EM-10 | Low | Emergency terms are hidden from the observation on a solvent, loan-free farm |
| EM-11 | Low | `recordDefaultReputation` logs the loan default with the message "forward contract defaulted" |
| EM-12 | Low | Draw response computes `interestChargedPerPeriodCents` with a second rounding expression instead of `emergencyMicroLoanInterestCents` |

Historical findings from the earlier audit pass: EM-01, EM-02 and EM-04 are re-checked as resolved in current source (see [findings-and-fixes.md](findings-and-fixes.md#resolved-historical-findings)).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-and-cap.md](stage-1-identity-and-cap.md)
- [stage-2-eligibility.md](stage-2-eligibility.md)
- [stage-3-periodic-interest.md](stage-3-periodic-interest.md)
- [stage-4-repayment-and-default.md](stage-4-repayment-and-default.md)
- [stage-5-solvency-and-nav.md](stage-5-solvency-and-nav.md)

## Method

- Read the non-test `lat.md/` docs, `README.md`, `CHANGELOG.md`, the current engine/credit/finance/registry sources, the Night composer, observation, invariants and scoring.
- Re-derived every instrument stage from current source rather than trusting earlier reports; prior reports were used only as hints.
- No files under `src/`, `tests/`, catalogs, configuration or `lat.md/` were modified. No runtime probe or test command was executed.

