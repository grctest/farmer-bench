# Operating line of credit — entity readiness audit

Prompt: `prompts/plan-prompt/finance-01-operating-line.md`.
Workspace snapshot: commit `04d291f4c` (2026-12-16). Evidence read from `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — draw/repay/interest/rollover/covenants are live and source-verified; the status readout does not publish the operating-line rate it actually charges, and repayment can report `OK` while paying nothing. |
| Economic viability | **Not verifiable** — no authorized fixed-seed runtime run; no entity-specific profitability evidence. |

Persona record for any future probe: seed `1`, default ruleset, standard opening scenario with an operating line, horizon 365 days. No dispatcher probe was run (no operator authorization), so runtime behavior is **not re-probed**.

## Evidence classes used

- **source-verified** — read from current `src/` symbols and `lat.md/` in this snapshot.
- **committed-artifact** / **historical** — only where a prior audit note is quoted; never used to establish current status.

## Documents

| Stage | Document |
|---|---|
| 1 Identity and terms | [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) |
| 2 Opening and eligibility | [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) |
| 3 Pricing and settlement math | [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) |
| 4 Nightly life and deadlines | [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) |
| 5 Cross-instrument gates | [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) |
| 6 Reputation and standing | [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) |
| 7 Observation and alerts | [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) |
| 8 Failure modes and recovery | [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) |
| 9 Profit, invariants, repeatability | [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification and limits | [verification.md](verification.md) |

## Key source anchors

`src/farmbench/engine/finance.ts#borrowOperatingLine` · `#repayOperatingLine` · `#accrueInterest` · `src/farmbench/engine/credit.ts#creditDecision` · `#DEFAULT_PRIME_PCT` · `#lenderStandingTermFactor` · `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` · `#covenantsNight` · `src/farmbench/engine/lender.ts#checkLenderCovenants` · `#rolloverOperatingLine` · `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`borrow_operating_line`, `repay_operating_line`, `get_credit_status`).
