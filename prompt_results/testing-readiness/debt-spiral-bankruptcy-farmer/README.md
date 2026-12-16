# Debt-spiral / bankruptcy farmer - testing-readiness record

Prompt: `prompts/testing_prompts/03-debt-spiral-bankruptcy-farmer.md` (file 3 of 15).

## Scenario

- Fixed seed: `1`; horizon 365 days (one crop year).
- Strategy: borrow to the limit, pledge collateral, miss payroll and term payments, keep overdrafts, repeat emergency micro-credit, try to sell pledged assets, ignore tax/lease obligations.
- Evidence labels: **source-verified** (cited symbol read this session); **historical** (`CHANGELOG.md`). No **runtime probe**: FarmBench needs Bun and this environment has only Node, so no run was executed.

## Documents

| Document | Covers |
|---|---|
| [credit-and-collateral.md](credit-and-collateral.md) | credit products, caps, rating, collateral, liens, covenants |
| [distress-payables-night.md](distress-payables-night.md) | overdraft distress, interest, payable wall, Night order/idempotence |
| [terminal-path-and-recovery.md](terminal-path-and-recovery.md) | bankruptcy reasons, three consumers, liquidation priority, discharge, recovery |
| [findings-and-fixes.md](findings-and-fixes.md) | severity-ranked findings with exact fixes |

## Headline

The insolvency path is guarded end to end in source: credit caps are finite, pledged assets cannot be sold without a posted payoff and lien release, `bankruptcyReason` is one authority shared by dispatcher/snapshot/scoring, and the terminal settlement uses explicit liquidation priority and debt discharge. The main gap is recoverability documentation: the sticky markers (`defaultedLoanId`, `mandatoryPaymentFailure`) clear only through specific code paths, and nothing in the agent surface explains that cure in one place.
