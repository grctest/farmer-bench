# Stage 6–7: Terminal path, liquidation priority and recovery

Intent sources: `lat.md/scoring.md` (NAV and outcomes), `lat.md/finance.md` (Obligations, tax, and bankruptcy), `lat.md/information-programs.md` (Insolvency and support), `lat.md/finance-night.md` (Lending and covenants).

Source paths: `src/farmbench/engine/scoring.ts#bankruptcyReason`, `#isBankrupt`, `#scoreFarmRun`, `#terminalSettlementPayout`; `src/farmbench/engine/state/nav.ts#navFor`, `#terminalNavCents`; `src/farmbench/engine/facade.ts#snapshot`, `#computeNavSnapshot`; `src/farmbench/runner/dispatcher.ts#invokeTool` (BANKRUPT gate); `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`; `src/farmbench/engine/fsa.ts#liquidationPriority`, `#debtDischarge`, `#insolvencyRecovery`, `#isInsolvent`; `src/farmbench/tools/registry/finance.ts#get_insolvency_status`; `src/farmbench/engine/finance.ts#repayTermLoan`.

## 6. Terminal path (runtime-probed)

### Threshold and precedence

`bankruptcyReason` returns the first applicable reason in fixed order:

| Input state | Result |
|---|---|
| `insolventDays: 2` | `null` |
| `insolventDays: 3` | `insolvent` (`isBankrupt` true) |
| `defaultedLoanId` set | `loan_default` |
| `mandatoryPaymentFailure` set | `payment_failure_cascade` |
| `cashCents < -200000`, `debtCents >= operatingLineCents`, `negativeCashDays: 4` | `null` |
| same at `negativeCashDays: 5` | `persistent_negative_cash` |
| all four conditions present | `loan_default` > `payment_failure_cascade` > `insolvent` > `persistent_negative_cash` |

### Single authority across snapshots, scoring and dispatcher

| Surface | Probe | Result |
|---|---|---|
| Scoring | `scoreFarmRun(base, insolventState, 'completed')` | `outcome: 'bankrupt'` (caller outcome overridden); chosen terminal `17,426,350c` equals `terminalBases.forced`, not holding `22,178,500c` |
| Snapshot | `snapshot` on a `defaultedLoanId` state | `navBasis: 'forced'`, `navCents` equals `forcedLiquidationNav` (`26,385,550c` vs holding `31,137,700c`) |
| Dispatcher mutation | `invokeTool(blockedSession, 'borrow_operating_line', …)` | `BANKRUPT`, `data.reason: 'loan_default'` |
| Dispatcher read-only | `invokeTool(blockedSession, 'get_insolvency_status', {})` | `OK`, returns `reason`, `liquidationOrder: [cash, equipment, land, livestock, inventory]`, `remainingDebtCents`, `payoutCents` |
| `get_insolvency_status` while solvent | — | `insolvent:false`, `reason:null`, empty order, zero recovery/payout (`advisoryOnly:true`) |

### Liquidation priority and debt discharge

| Probe | Result |
|---|---|
| `liquidationPriority` | cash 1, equipment 2, land 3, livestock 4, inventory 5, unknown 99 |
| `debtDischarge(1000, 400)` / `(1000, 2000)` | remaining 600 / 0 (never negative) |
| `insolvencyRecovery({debt:500, assets:100, recoveries:{inventory:200, cash:100, equipment:200}})` | order `[cash, equipment, inventory]`, recovered 500, remaining debt 0 |
| `isInsolvent(300, 1000)` / `(50, 1000)` | `false` / `true` (20% default threshold) |
| `terminalSettlementPayout(insolventState, undefined, 0)` | `settled:true`, payout 17,385,550c, liquidation order cash → equipment → land → livestock → inventory, remaining debt 0, discharged 108,000c |

## 7. Recovery (runtime-probed)

| Probe | Result |
|---|---|
| Clear `insolventDays` (0) before day 3 | `bankruptcyReason` → `null` |
| `repayTermLoan` on a defaulted emergency micro-loan (engine) | `clearedDefault: true`, `defaultedLoanId: null`, `bankruptcyReason` → `null` |
| `invokeTool(session, 'repay_term_loan', {loanId})` on a run that already reports `loan_default` | `BANKRUPT` (mutation blocked) |

Conclusion: the engine clears the default and restores solvency when a defaulted term loan is repaid, and clearing `insolventDays` (or the underlying negative condition) clears the gate. Once `bankruptcyReason` is non-null, the dispatcher's terminal gate intentionally blocks all mutating repayment tools, so `loan_default` cannot be cured through the public tool surface. That is fail-closed and consistent with the terminal contract, but it means the documented "repay and continue" recovery only exists before the third insolvency day; it is not reachable through the dispatcher once `loan_default` fires.

## Stage status

- Evidence class: `runtime-probed` (fixed-seed engine, snapshot, dispatcher and FSA checks).
- Terminal gate behaves as documented; no silent continuation path was found.
- Findings affecting this stage: F4 (covenant default does not feed the terminal gate).
