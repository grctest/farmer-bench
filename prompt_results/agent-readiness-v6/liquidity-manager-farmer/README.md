# Liquidity-manager farmer - agentic readiness audit (re-run)

Source-only audit of the cash-flow-guardian persona (obligations, projection,
operating line and term credit, servicing, covenants, solvency) against current
source. No runtime probe was run.

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Verdict

**Partially functional.** Technical support and economics are reported
separately.

- **Technical support:** the treasury surface is broad and state-derived.
  Obligations, both NAV bases, credit status, lender status, borrowing and
  repayment, term credit, emergency micro, refinance, collateral pledge and
  lien release are registered, phase-correct, and feed one Night finance order
  with interest accrual, term-loan service, automatic line draws, covenant
  checks and overdraft distress. Caller rating/rate/amount overrides are
  ignored (or restricted to an explicit `whatIf` readout). Remaining gaps: the
  cash-flow projection is payables-only (no receivables/income), a granted
  lender consent marker is never consumed so it suppresses the new-debt
  covenant marker forever, and the two credit readouts expose different
  what-if surfaces.
- **Economic viability:** **not established**. Solvency mechanics are live,
  but no fixed-seed 365-day run exists in this re-run and a disciplined policy
  is not proven profitable.

## Documents

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation reads |
| [stage-2-projection.md](stage-2-projection.md) | Cash-flow projection |
| [stage-3-borrowing.md](stage-3-borrowing.md) | Borrowing and underwriting |
| [stage-4-servicing.md](stage-4-servicing.md) | Servicing and Night accrual |
| [stage-5-covenants.md](stage-5-covenants.md) | Covenants and collateral |
| [stage-6-alerts.md](stage-6-alerts.md) | Alerts and recovery |
| [stage-7-solvency.md](stage-7-solvency.md) | Solvency, repeat, durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, fixes, regressions |
| [verification.md](verification.md) | Verified/not verified, queries, limits |

## Evidence labels

`source-verified`, `committed-artifact`, `runtime-probed`, `historical`. Every
claim here is `source-verified` unless stated otherwise.

## Prior-finding status re-derived from source

- V34-01 (`get_credit_status` caller overrides) - **substantially resolved**:
  overrides are honoured only under `whatIf: true` and are echoed in
  `ignoredArgs` otherwise (`src/farmbench/tools/registry/finance.ts:1231-1277`).
- V34-02 (lender/credit what-if shape differs) - **still open, Low**: 
  `get_lender_status` what-if accepts `guaranteePct`,
  `guaranteedAmountCents`, `baseRateBps`, `tierCapCents`, `filedDocuments` and
  `openBreaches` (`finance.ts:1448-1499`) that `get_credit_status` does not;
  both label the result `hypothetical`.
- V34-03 (payables-only projection) - **still open, Medium**:
  `project_cash_flow` reports `receivablesModeled: false` and
  `basis: CASH_FLOW_PROJECTION_BASIS` (`finance.ts:1076-1138`).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |
