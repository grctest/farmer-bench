# Stage 4: Terminal bankruptcy and liquidation

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Single terminal authority | `scoring.ts#bankruptcyReason` (1516-1534), `#isBankrupt` (786-787) | source-verified | Guarded |
| Dispatcher gate | `dispatcher.ts` (1196-1206), `invoke-guards.ts#isTerminatedCallBlocked` (18-20) | source-verified | Guarded |
| Scoring uses forced basis when bankrupt | `scoreFarmRun`; `scoring.md:13`; `tests/unit-scoring.md:15` | source-verified | Guarded |
| Insolvency-day accrual basis | `lending-night.ts:193-204` | source-verified | **Mismatch (DB-1)** |
| Liquidation priority | `fsa.ts#liquidationPriority` (214-226), `#insolvencyRecovery` (259-288), `#debtDischarge` (229-244) | source-verified | Guarded |
| NAV basis | `state/nav.ts#navFor` (29-35) | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: `get_insolvency_status` publishes the reason and forced-basis settlement.
- **Registration/availability**: read-only.
- **Handler**: reads `bankruptcyReason` and `insolvencyRecovery`.
- **Engine mutation**: `bankruptcyReason` returns the first of `loan_default`, `payment_failure_cascade`, `insolvent` (`insolventDays >= 3`), `persistent_negative_cash`.
- **Scheduler/Night caller**: `covenantsNight` increments `negativeCashDays` and `insolventDays` and promotes a payment-failure candidate.
- **Persisted state/invariants**: `finance.defaultedLoanId`, `mandatoryPaymentFailure`, `insolventDays`, `negativeCashDays`.
- **Observation/alert**: `forcedWindowDeadline` advisory; forced basis in snapshot.
- **Ledger/NAV**: `scoreFarmRun` overrides a caller `completed` with `bankrupt` and selects the forced basis.
- **Source symbol file:line**: `src/farmbench/engine/scoring.ts:1516-1534`; `src/farmbench/engine/finance/lending-night.ts:193-204`.
- **Evidence class**: source-verified.

## DB-1

`insolventDays` is incremented from `computeNav(next).total < 0` (`lending-night.ts:194`), which is the **holding** mark. The glossary says forced liquidation "is the authority used for insolvency and NAV comparisons" (`glossary.md:21`), and terminal scoring uses the forced basis. A farm with positive holding NAV but negative forced-liquidation NAV therefore never accrues `insolventDays` and is not declared insolvent, even though a terminal forced settlement would be underwater.

Runtime: not re-probed.
