# Emergency microloan — entity readiness audit (re-run)

Prompt: `prompts/plan-prompt/finance-10-emergency-microloan.md`.
Audit date: 2026-12-18. Scope: the single instrument `request_emergency_micro` and its
cash flows only. All findings below are re-derived from the current `src/` tree; the
prior report in this folder was read as a historical lead only.

## Persona record (adopted, no runtime probe)

| Field | Value |
|---|---|
| Fixed seed | `1` (recorded for any future evidence; no dispatcher probe run) |
| Ruleset | Default published ruleset (no overrides) |
| Opening scenario | Standard 365-day opening farm, solvent, no default |
| Horizon | 365 days, 4 phases/day (M/A/E/N + R), 1,460 ticks |
| Agent stance | Draw only while `emergencyMicroDistressReason` is non-null; honour the 10-day due day; repay once; track lender standing |
| Probe | **Not run.** No operator authorization for a fixed-seed public-dispatcher probe, and tests are forbidden for this audit. Runtime behavior **not re-probed**. |

## Verdicts

| Axis | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — draw, cap, unique id, distress gate, once-per-10-day Night charge, due-day servicing, default memory and NAV debt bucket are live and single-sourced; but `refinance_loan` can convert a micro draw into a next-year, dual-accrual loan (EM-REFI), the loan row publishes `annualInterestBps: 0` (EM-BPS), and the "flat" charge base is the balance rather than principal (EM-COMPOUND). |
| Economic viability | **Not verifiable** — no authorized fixed-seed run; the 8%/10-day (~292%/yr) rate is provisional and punitive by design (EM-RATE). |

## Gate coverage (prompt §3)

| Gate | Result | Where |
|---|---|---|
| Exposed | Pass | One `request_emergency_micro` registration; provider-visible; `amount`/`amountCents` aliases admitted |
| Reachable | Pass | `emergencyMicroDistressReason` gate; cap published; no caller-forged cash |
| Executed | Pass | `requestEmergencyMicro` → `issueTermLoan` posts cash once; rejected draw posts nothing |
| Effective | Pass | `emergencyMicroLoanDrawCents` caps; `accrueEmergencyMicroInterest` charges once per period |
| Observable and recoverable | Pass | `emergencyLoan` observation, due deadline with `repay_term_loan`, `NOT_ELIGIBLE`/`ALREADY_CLOSED` codes; no crash path found in source |
| Settled and durable | Pass | Once keys + `defaultedLoanId` persist; ledger invariant; NAV debt bucket |
| Repeatable and economical | **Partial** | Second draw after repayment works and ids are never reused, but the refinance path (EM-REFI) and latent balance-based charge (EM-COMPOUND) break the published-term contract |

## Findings summary

| ID | Severity | One-line |
|---|---|---|
| EM-REFI | **High** | `refinance_loan` mints a replacement that inherits `EMERG-MICRO-`, matures past the horizon and is accrued by two authorities |
| EM-COMPOUND | Low | `accrueEmergencyMicroInterest` charges 8% of `balanceCents` (latent; not reachable before due-day servicing) |
| EM-BPS | Low | Term-loan row / `get_credit_status` publish `annualInterestBps: 0` for a ~292%/yr instrument |
| EM-RATE | Low | The 8%/10-day rate is provisional; economic viability not established by source |

Counts: Critical 0 · High 1 · Medium 0 · Low 3.

## Documents

- [stage-1-identity-and-cap.md](stage-1-identity-and-cap.md)
- [stage-2-eligibility.md](stage-2-eligibility.md)
- [stage-3-periodic-interest.md](stage-3-periodic-interest.md)
- [stage-4-repayment-and-default.md](stage-4-repayment-and-default.md)
- [stage-5-solvency-and-nav.md](stage-5-solvency-and-nav.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS` · `#EMERGENCY_MICRO_PERIOD_PCT` ·
`#EMERGENCY_MICRO_PERIOD_DAYS` · `#EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT` ·
`#EMERGENCY_MICRO_LOAN_PREFIX` · `#emergencyMicroLoanDrawCents` ·
`#emergencyMicroLoanInterestCents` · `#emergencyMicroDistressReason` ·
`#openEmergencyMicroLoan` · `#emergencyMicroCreditObservation` ·
`src/farmbench/engine/finance.ts#requestEmergencyMicro` ·
`#accrueEmergencyMicroInterest` · `#issueTermLoan` · `#repayTermLoan` ·
`#serviceDueTermLoans` · `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` ·
`src/farmbench/tools/registry/finance.ts#request_emergency_micro` · `#repay_term_loan` ·
`#refinance_loan` · `#get_credit_status` ·
`src/farmbench/engine/observe-alerts.ts` (term-loan due deadline) ·
`src/farmbench/engine/finance/compliance-night.ts` (due reminders) ·
`src/farmbench/engine/state/invariants.ts` (ledger/loan parity) ·
`src/farmbench/engine/scoring.ts#computeNav` (NAV debt bucket).

## Evidence classes

| Class | Use in this audit |
|---|---|
| source-verified | All stage matrices, traces and findings (current `src/` reads) |
| committed-artifact | None used to establish current status |
| runtime-probed | None — no probe, no tests |
| historical | Prior report in this folder; prompt EM-01/EM-02/EM-04 resolution notes |
