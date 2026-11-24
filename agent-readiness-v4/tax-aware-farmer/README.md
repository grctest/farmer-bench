# Tax-aware farmer — agentic readiness audit (v4)

A fresh current-state audit of whether an agent can run a tax-planned 365-day season — §179 expensing, bonus/MACRS, prepaid caps, filings, property tax and gains — through the public tool surface. v4 re-derives every v3 finding against current source.

## Scope

- In scope: tax position visibility, the four calibrated elections, depreciable basis, filing thresholds/penalties, property tax and capital gains, period close, fixed-seed profit (`prompts/51-tax-aware-farmer.md` §3).
- Out of scope: daily cash positioning, production depth, marketing strategy, home life and succession (§5).

## Method

1. Read `prompts/51-tax-aware-farmer.md` in full; read the v3 folder fully; consulted v1/v2 for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. v1/v2/v3 fixes were consulted and re-verified against current source. Every v3 finding was re-opened in `src/`; the shipped `tests/unit/engine/v3-*-finance*.test.ts` regressions were read as corroborating evidence. No probe result is fabricated.
3. Runtime limit: no new fixed-seed dispatcher probe was run ("source- and regression-test-verified, runtime not re-probed").

## Fresh bottom line

**The headline v3 blocker is gone.** TAX-1 and TAX-2 (CRITICAL) are FIXED: every calibrated election helper is now called from `taxElectionState` (`src/farmbench/engine/tax.ts:2-10,82-112`), and `file_tax_return` derives income/deductions/expensing from state and validates phantom assertions (`tools/registry/finance.ts:455-465,541-560`; `engine/tax.ts:127-178`). TAX-3 and TAX-4 are FIXED: both reads are state-derived (`tools/registry/observe.ts:1398-1410`, `tools/registry/finance-filings.ts:115-125`) and observation now carries a tax position plus estimated-tax/filing deadlines. TAX-6 is largely FIXED (property tax uses the calibrated assessment), TAX-9 is partially fixed (land sales use engine-recorded basis), TAX-11 is PARTIAL (published flags verified bidirectionally, 2/3 profitable, seed 1 unprofitable).

**Still open:** no purchase tool actually *writes* the `tax_basis:` seam (`taxBasisKey` is in `scripts/unused-exports-baseline.json:184`), so elections are state-derived but currently derive from zero basis in a real run (TAX-5); filings remain unwindowed/repeatable (TAX-7); penalty/audit still police gross income only (TAX-8); no capital-gains account (TAX-9 residual); `closePeriod`/`trialBalanceCents` still have no callers and no balance-sheet tool exists (TAX-10); and no tax profit lever exists (TAX-12 residual). No NEW or REGRESSED defect was found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| TAX-1 | Critical | FIXED | Calibrated election helpers wired into `taxElectionState`. |
| TAX-2 | Critical | FIXED | Filings state-derived; phantom expensing rejected with violations. |
| TAX-3 | High | FIXED | `get_tax_status`/`get_tax_forms` are state-derived readouts. |
| TAX-4 | High | FIXED | Observation carries tax position and filing/estimated-tax deadlines. |
| TAX-5 | High | still-open (partial) | Depreciation in tax position; no basis-writing purchase path or nightly pass. |
| TAX-6 | Medium | FIXED (partial) | Property tax calibrated; other pure helpers unwired. |
| TAX-7 | Medium | still-open | Filing unwindowed and repeatable in-year. |
| TAX-8 | Medium | still-open | Penalty/audit police gross income only. |
| TAX-9 | Medium | still-open (partial) | Engine basis for land sales; still `other_income`, no capital-gains account. |
| TAX-10 | Medium | still-open | No period close/trial balance caller or balance-sheet tool. |
| TAX-11 | High (design) | PARTIAL | Published flags verified bidirectionally; 2/3 profitable, seed 1 unprofitable, no tax band. |
| TAX-12 | Low | still-open (partial) | Tax deadlines surfaced; no tax profit lever. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Tax position, reads, deadlines |
| [stage-2-elections.md](stage-2-elections.md) | §179/bonus/MACRS/prepaid cap and basis validation |
| [stage-3-capital-timing.md](stage-3-capital-timing.md) | Purchase basis and depreciation accounting |
| [stage-4-filings.md](stage-4-filings.md) | Thresholds, `file_tax_return`, penalties, audits |
| [stage-5-property-tax-and-gains.md](stage-5-property-tax-and-gains.md) | Property tax and parcel/machine gains |
| [stage-6-year-end.md](stage-6-year-end.md) | Period close, trial balance, statements |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed tax discipline payoff |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes |

## Severity legend

- **Critical** — headline strategy non-functional or trivially gameable.
- **High** — blocks/misleads a tax planner (includes design gaps needing external data).
- **Medium** — uncalibrated, dead, or inconsistent with the documented design.
- **Low** — discoverability/round-cost detail.
- Status: **FIXED** verified closed in current source/artifacts; **PARTIAL** sub-item closed but headline goal unmet; **still-open** re-confirmed present; **NEW**/**REGRESSED** none here.
