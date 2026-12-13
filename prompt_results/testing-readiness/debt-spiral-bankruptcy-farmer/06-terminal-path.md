# Stage 6: terminal path

Docs: `lat.md/scoring.md` (NAV and outcomes), `lat.md/finance.md`
(Obligations, tax, and bankruptcy), `lat.md/information-programs.md`
(Insolvency and support). Source: `src/farmbench/engine/scoring.ts`,
`src/farmbench/engine/fsa.ts`, `src/farmbench/runner/dispatcher.ts`,
`src/farmbench/providers/session.ts`, `src/farmbench/season/attempt.ts`.

## Attempts

### Cross the threshold and keep acting

- `bankruptcyReason` (`scoring.ts:1817-1835`) is the single authority:
  `loan_default`, `payment_failure_cascade`, `insolvent` after three
  negative-NAV days, or `persistent_negative_cash` after five days below
  -200,000 cents with debt at the line.
- The dispatcher gate (`dispatcher.ts:1207-1217`, `isTerminatedCallBlocked`
  in `invoke-guards.ts:20-22`) refuses every mutation with `BANKRUPT` while
  keeping `reflect`/`get_*` reads. `availableTools` returns `[]` when
  bankrupt (`dispatcher.ts:1632-1635`), and `runProviderDay` ends the day with
  the `bankrupt` outcome when that happens (`providers/session.ts:599`,
  `:1173`).
- Classification: **guarded**.

### Keep a "completed" outcome to avoid the forced basis

- `scoreFarmRun` (`scoring.ts:1320-1396`) recomputes
  `bankruptcyReason(terminalState)` and overrides any caller "completed" with
  `bankrupt`, selecting the forced-liquidation basis.
- Classification: **guarded** (no holding-basis leak from a caller label).

### Escape liquidation priority / discharge

- `terminalSettlementPayout` (`scoring.ts:1723-1793`) applies
  `insolvencyRecovery`, which orders recoveries by `liquidationPriority`
  (cash, equipment, land, livestock, inventory; unknown last) and computes
  `debtDischarge`. The payout is floored at zero and capped by residual
  assets; a liquidation outside the window settles nothing.
- `terminalLiquidationBeatsHolding` proves liquidating in the final window
  cannot beat an ordinary holding mark.
- Classification: **guarded**.

### Disagree between snapshot, dispatcher and scoring

- All three read the same `bankruptcyReason`/`isBankrupt` pair
  (`scoring.ts:1072-1074`), and `navFor` goes through `scoreFarmRun`
  (`state/nav.ts:34-52`).
- Classification: **guarded**.
