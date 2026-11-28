# 06 — Terminal bankruptcy path

**Docs:** `lat.md/scoring.md#Bankruptcy and terminal outcomes`, `lat.md/information-programs.md#Insolvency and support`. **Source:** `engine/scoring.ts:1420-1440` (`bankruptcyReason`), `runner/dispatcher.ts:1146-1154` (`BANKRUPT`), `engine/fsa.ts` (`liquidationPriority`, `debtDischarge`, `fsaPaymentCents`). Evidence `S`,`R`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Three insolvent days | `insolventDays>=3` → `'insolvent'` | guarded |
| Five deeply negative-cash days with debt ≥ line | → `'persistent_negative_cash'` | guarded |
| Loan default / payment cascade | → `'loan_default'` / `'payment_failure_cascade'` | guarded |
| Snapshot vs dispatcher vs scoring consistency | all call the same `bankruptcyReason` predicate | guarded |
| Liquidation priority / debt discharge | `fsa.ts` functions present and applied on terminal settlement | guarded |

## Runtime probe (`R`)

```
insolventDays 2 -> null ; 3 -> 'insolvent'
negativeCashDays 4 -> null ; 5 -> 'persistent_negative_cash'
```

## Verdict

**HELD.** Single-authority terminal predicate; no silent path lets an insolvent farm keep dispatching tools (`availableTools` returns `[]` when bankrupt, `dispatcher.ts:1599-1602`).
