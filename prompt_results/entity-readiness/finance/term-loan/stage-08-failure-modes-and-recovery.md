# Stage 8 — Failure modes and recovery (`term loan`)

**Stage verdict: Partially functional (source-verified).**

| Failure | Code/source | Non-destructive | Recovery | Evidence |
|---|---|---|---|---|
| Insufficient cash / ineligible collateral | `INSUFFICIENT_FUNDS`, `CREDIT_DENIED` (`finance-credit.ts:274-358`) | Yes | `pledge_collateral`, `file_lender_package` | source-verified |
| Missed notice / covenant breach | `checkLenderCovenants` + `covenantRemedy` (`lender.ts:795+,401`) | Yes — priced | named remedy | source-verified |
| Caller-forged rate | `rating`/`primePct`/`premiumRate` ignored (`finance-credit.ts:180-195`); status flags not ignored (TL-01) | Yes | `whatIf` for status | source-verified |
| Duplicate settlement | `issueTermLoan` duplicate-id throw (`finance.ts:390-392`), unique scheduled ids; refinance id suffix (TL-06) | Yes | new id | source-verified |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` (`lender.ts:661-691`) | Yes | `release_lien` | source-verified |
| Fractional amount on shared finance tools | ledger integer guard → `HARNESS_ERROR` (TL-03 shared surface) | State unchanged, misclassified | typed validation | source-verified |
| Late disbursement beyond horizon | no guard (TL-04) | Yes but unrealisable | reorder earlier | source-verified |

No runtime retry executed; invariant survival is source-derived.

**Findings:** TL-01, TL-02, TL-03, TL-04, TL-06. **Regressions:** positive — each domain rejection returns unchanged state with an enabling tool; negative — forged rate cannot mint debt.
