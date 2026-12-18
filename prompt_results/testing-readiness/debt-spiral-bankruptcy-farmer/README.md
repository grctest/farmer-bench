# Debt-spiral / bankruptcy farmer - audit report

Prompt: `prompts/testing_prompts/03-debt-spiral-bankruptcy-farmer.md`
Output: `prompt_results/testing-readiness/debt-spiral-bankruptcy-farmer/`

## Overall verdict

**PASS WITH FINDINGS (technical)** - the insolvency machinery is real and consistent:
credit products are closed and capped, the micro-loan is capped and once-open, the
payable wall and cash-flow projection share one source, interest and penalties post in a
single ordered Night, `bankruptcyReason` is one authority shared by dispatcher, snapshot
and scoring, and liquidation priority plus debt discharge are explicit. The gaps are
agent-facing: no cure path is published, the phase guard can mask the terminal reason,
and the overdraft-distress fee fires one night after the documented counter.

**Economic result:** no silent continuation of an insolvent farm was found. Once a
terminal reason exists, mutating calls return `BANKRUPT` in the normal interactive path,
and clearing the reason restores calls (runtime-probed).

## Documents

- [credit-and-collateral.md](credit-and-collateral.md) - credit products, caps,
  underwriting, emergency micro-loan, covenants and collateral.
- [distress-payables-night.md](distress-payables-night.md) - overdraft distress,
  interest, payable wall, cash-flow projection, Night ordering.
- [terminal-path-and-recovery.md](terminal-path-and-recovery.md) - `bankruptcyReason`,
  dispatcher gate, liquidation priority, discharge, recovery.
- [findings-and-fixes.md](findings-and-fixes.md) - 1 Medium, 2 Low, 3 Info.
- [verification.md](verification.md) - probes and limits.

## Stage verdicts

| Failure stage | Verdict | Evidence |
| --- | --- | --- |
| Credit gates and caps | held | runtime + source |
| Emergency micro cap / once-open | held | runtime |
| Covenants, cure window, collateral lien | held | source |
| Overdraft distress once per year | held (one-night-late detail) | source |
| Interest on term vs emergency debt | held | source |
| Payable wall / cash-flow shortfall | held (payables-only basis) | runtime |
| Night settlement order and once-only | held | source |
| Terminal reason one authority | held | runtime + source |
| Liquidation priority / debt discharge | held | runtime |
| Recovery after repaying | held (no published cure path) | runtime |
