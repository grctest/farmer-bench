# Operating line of credit — entity readiness audit

Prompt: `prompts/plan-prompt/finance-01-operating-line.md`.
Repo audited: working tree of `/workspace/farmer-bench` at `4c62961e3` plus uncommitted post-remediation edits, audited 2026-12-17. No source, test, catalog, config or `lat.md/` file was modified.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the facility, nightly interest, repayment, rollover, covenants, lien guards and NAV settlement are live and source-verified; draw eligibility, rate disclosure, no-op repayment, the permanent rollover freeze and the equipment collateral identity split are real defects. |
| Economic result | **Not verifiable** — no authorized fixed-seed runtime run, and no entity-specific profitability evidence. The line itself generates no revenue; its economics are interest cost plus covenant consequences. |

## Persona record (fixed for this audit)

| Parameter | Value |
|---|---|
| Seed | `1` (the repo's scripted reference seed set is 1/2/3 in `docs/reference/scripted-year-baseline.json`) |
| Ruleset | `realism_v1` (the sole ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | Standard difficulty, standard opening: 40-acre leased field, `STARTING_CASH_CENTS = 10_000_000`, `OPERATING_LINE_CENTS = 5_000_000`, `debtCents = 0` (`src/farmbench/engine/scenario.ts`) |
| Horizon | 365 days, 4 phases per day (1,460 ticks), `SEASON_HORIZON_DAYS` |
| Runtime probe | **Not run** — no operator authorization. Runtime behavior is not re-probed. |

## Evidence classes used

- **source-verified** — read directly from current `src/` symbols or `lat.md/` in this snapshot.
- **committed-artifact** — a committed JSON/MD artifact; dated evidence, never proof that today's source behaves identically.
- **runtime-probed** — none in this audit.
- **historical** — a prior audit note or changelog entry quoted for context only.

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
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification and limits | [verification.md](verification.md) |

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 6 |
| Low | 9 |

## Key source anchors

`src/farmbench/engine/finance.ts#borrowOperatingLine` · `#repayOperatingLine` · `#accrueInterest` · `#serviceDueTermLoans` · `#requestEmergencyMicro` · `src/farmbench/engine/credit.ts#creditDecision` · `#creditRatePct` · `#DEFAULT_PRIME_PCT` · `#lenderStandingTermFactor` · `#EMERGENCY_MICRO_LOAN_CAP_CENTS` · `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` · `#covenantsNight` · `src/farmbench/engine/lender.ts#checkLenderCovenants` · `#rolloverOperatingLine` · `#resolveCollateralValueCents` · `#lienSaleGuard` · `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`borrow_operating_line`, `repay_operating_line`, `get_credit_status`, `get_lender_status`) · `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` (`request_credit`, `file_lender_package`, `pledge_collateral`, `release_lien`, `pay_off_lien`).
