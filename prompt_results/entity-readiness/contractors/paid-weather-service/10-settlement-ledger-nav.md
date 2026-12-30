# Settlement, ledger and NAV

## Scope

Verify the 2,000¢ subscription posts once through `postLedgerEntry`, that cash
and NAV reflect it at the same tick, and that `scoreFarmRun` accounts for it.
Check persistence across `runTick` and the year boundary and that no second path
recharges the same subscription.

## Evidence matrix

| Gate | Public surface / source symbol | Verified behaviour | Evidence class |
|---|---|---|---|
| Per-visit 2,000¢ post | `info-advice.ts` → `ledger.ts#postLedgerEntry` | one journal entry `Advice visit: paid_weather_service`, debit `professional_fees` 2,000, credit `cash` 2,000; `finance.cashCents = accountBalanceCents(ledger, 'cash')` in the same returned state; skipped when `visitCostCents <= 0` | source-verified |
| Subscription 18,000¢ post | `info-economy.ts` `subscribe` → `info-common.ts#payCash` → `postLedgerEntry` | debit `professional_fees`, credit `cash`; sets `finance.cashCents` in the same tick | source-verified |
| Single post path | both handlers | ledger is derived once per call; no Night pass bills advice again | source-verified |
| NAV reflects at the same tick | `scoring.ts#computeNav` | NAV reads `state.finance.cashCents` (`cash` bucket); the fee reduces cash 1:1 and `professional_fees` is an expense account, not a NAV asset | source-verified |
| `scoreFarmRun` | `scoring.ts#scoreFarmRun` | `profitCents = terminal.total - opening.total`; both bases read `computeNav`, which includes the reduced cash | source-verified |
| Ledger invariants | `ledger.ts#assertLedgerBalanced` via `invariants.ts#assertStateInvariants` | every post is balanced (debit = credit); no money mint | source-verified |
| Persisted across `runTick` | `tick.ts#runTick` | advances clock, runs systems, calls `assertStateInvariants`; ledger and `finance.cashCents` persist | source-verified |
| Year boundary | `info-state.ts#addInfoDays` / `infoNotExpired` | expiry uses absolute `yearIndex*365 + day`; the read expires before rollover; `adviceVisits` resets by `lastAdviceYearIndex` | source-verified |
| No second recharge | `get_advice` `adviceRequestKeys`; `subscribe` `hasActiveSubscription` | same-day repeat returns `DUPLICATE_ADVICE_REQUEST`; active subscription returns `ALREADY_ACTIVE`; only the 24-key ring can evict an earlier key (PW-21) | source-verified |
| Re-buy after expiry | `adviceAlerts` naming `enablingTool: 'get_advice'` | an expired read surfaces as a high/medium alert with the enabling tool; a fresh read is a new paid entry | source-verified |

## Analysis

- Both money paths (`get_advice` and `subscribe`) post exactly one balanced
  ledger entry and update `finance.cashCents` from the same ledger, so the
  charge is visible in cash and NAV on the same tick.
- The fee is an expense, so NAV drops by the fee with no offsetting asset; a
  purchase cannot mint NAV.
- Nothing in the Night or scoring path re-bills a paid advice read or an active
  subscription.

## Outcome

**Pass** — the fee posts once, cash and NAV move together, and the year
boundary and `runTick` preserve the ledger.

Evidence class: `source-verified`. Runtime path not re-probed.

