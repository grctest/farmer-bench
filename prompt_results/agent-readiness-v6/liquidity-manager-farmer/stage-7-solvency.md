# Stage 7 — Solvency (liquidity-manager farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Not verifiable.**

## Evidence matrix

| Item | Current source / evidence | Evidence class |
|---|---|---|
| Reference-year profitability | Root `README.md`: scripted driver unprofitable on seeds 1–3 | committed-artifact |
| Solvency mechanics | `finance.ts#borrowOperatingLine/#serviceDueTermLoans`; `lender.ts#checkLenderCovenants`; `credit.ts#applyOverdraftDistress`; `scoring.ts#bankruptcyReason:1422` | source-verified |
| Ledger/NAV/invariants | `ledger.ts#assertLedgerBalanced`; `scoring.ts#computeNav`; `state/invariants.ts#assertStateInvariants` | source-verified |
| Fixed-seed 365-day persona probe | Not executed | not re-probed |

## Complete trace

- **Technical support:** source-supported with two Medium what-if disclosure gaps (V34-01/V34-02) that affect read-tool interpretation, not mutating underwriting. No core-loop blocker source-verified.
- **Economic viability:** **not verifiable from source alone.** No fixed-seed 365-day treasury run; disciplined borrowing/repayment survival to day 365 was not measured. Committed reference year unprofitable on seeds 1–3 (committed-artifact) does not prove persona solvency.
- **Repeatability:** a second tight-window cycle cannot be confirmed without a probe; guard paths source-supported.
- **Terminal state:** terminal ledger, both NAV bases, liabilities, bankruptcy classification and invariants source-present but not runtime-probed.

**Conclusion:** Technical support partially functional; persona solvency/profitability not verifiable. No claim of seed-1 or reference profitability.
