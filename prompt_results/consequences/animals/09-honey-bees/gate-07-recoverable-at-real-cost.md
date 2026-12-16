# Gate 7 - Recoverable at real cost

Prompt `09-honey-bees` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Recovery actions**: feed syrup, mite treatment with `mite_post_treatment_withdrawal_days`,
  requeen with recovery window, split (`splitGate`: queenright, >=10,000 population, health >= 50,
  no honey withdrawal, >=5 kg syrup, season room), reposition with stand plan, clean storage,
  harvest after withdrawal.
- **Cost authority**: catalog treatment/feed costs, `MOLT_COST_CENTS`-style priced actions,
  labour via owner/hired worker rates.
- **Once-only guards**: per-phase apiary chore cap 8, dose keys, contract once keys.
- **Residual damage**: taint, mite load, grade history, buyer standing.
- **Ledger/NAV**: balanced postings.

Result: **PASS**.
