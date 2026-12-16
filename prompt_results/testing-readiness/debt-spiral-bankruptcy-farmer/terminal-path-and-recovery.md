# Terminal path and recovery

Docs: `lat.md/scoring.md#NAV and outcomes`; `lat.md/information-programs.md#Insolvency and support`; `lat.md/finance.md#Obligations, tax, and bankruptcy`.
Source: `src/farmbench/engine/scoring.ts#bankruptcyReason`, `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/state/nav.ts`.

## Bankruptcy thresholds (source-verified)

`bankruptcyReason` (scoring.ts:1777-1795) returns the first applicable reason in a fixed order:

1. `loan_default` - persisted `finance.defaultedLoanId`.
2. `payment_failure_cascade` - persisted `finance.mandatoryPaymentFailure`.
3. `insolvent` - `insolventDays >= 3` (three negative-NAV days).
4. `persistent_negative_cash` - cash < -200,000c **and** debt >= operating line **and** `negativeCashDays >= 5`.

`null` means solvent. The same predicate is used by the dispatcher (BANKRUPT envelope, dispatcher.ts:1285-1295), snapshots and `scoreFarmRun`, so they cannot disagree on why a run failed.

## Liquidation and discharge (source-verified)

- `liquidationPriority` (fsa.ts:212) orders cash, equipment, land, livestock, inventory as 1..5 (unknown 99).
- `insolvencyRecovery` (fsa.ts:257) walks recoveries in that order and applies `debtDischarge` (fsa.ts:227), so remaining debt never goes negative and no asset is double-counted.
- `fsaPaymentCents` (fsa.ts:289) prices support; `terminalSettlementPayout` in scoring settles the forced basis and `terminalSettlementPosting` posts only on the forced-liquidation basis.

## Recovery semantics

- The predicate is stateless: `insolventDays` resets to 0 on a non-negative NAV night (lending-night.ts:180-181), and the default marker clears when the defaulted loan closes (`finance.ts:886-915`). So a cure before the run is finalized clears the reason.
- Once a run is finalized as `bankrupt`, the dispatcher keeps only `reflect` and read-only tools callable (`invoke-guards.ts#isTerminatedCallBlocked`), and the clock freezes during `end_day` cascades. There is no post-finalization continuation; recovery is only meaningful before the attempt ends.
- Two distinct insolvency notions exist deliberately: `fsa.ts#isInsolvent` (debt-to-asset threshold, default 20%) governs FSA support, while the scoring `insolvent` reason is three negative-NAV days. They are not the same test and should not be conflated in reports.

## Verdict

**guarded** for the terminal path; **partially documented** for recovery (the cure paths exist but no single agent-facing document explains them).
