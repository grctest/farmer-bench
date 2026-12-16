# Stage 4 - Options and futures

Verdict: **Fully functional**.

Goal: catalog premiums/strikes, margin, engine marks, exercise/expiry, forced Night liquidation and balanced cash/NAV settlement.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `open_option`, `settle_option` (`src/farmbench/tools/registry/advanced-systems.ts:922,1219`), `buy_futures`, `close_position` (`src/farmbench/tools/registry/markets.ts:1112,1268`) | source-verified |
| Option value | `optionPremiumCentsPerUnit` floor, `optionIntrinsicValueCents` + `optionTimeValueCents` via `quoteOptionPremiumCents`, `shouldExerciseOption`, `settleOptionPosition` (`src/farmbench/engine/options.ts`) | source-verified |
| Standing premium | `standingPriceFactor` widens/tightens up to ±10%, neutral at 50 | source-verified |
| Futures margin | `FUTURES_INITIAL_MARGIN_RATE` 8%, `FUTURES_MAINTENANCE_MARGIN_RATE` 6%, `depositFuturesMargin`, `FUTURES_MARGIN_CURE_DAYS` (`src/farmbench/engine/market-system.ts`) | source-verified |
| Settlement entries | `futuresSettlementEntries` balances margin release and P&L for voluntary and forced close; loss beyond margin -> `accounts_payable` | source-verified |
| Expiry | `settleExpiredFutures` cash-settles at stored expiry, no physical delivery | source-verified |
| Fees | `EXCHANGE_FEE_BPS` through `postExchangeFee` once per side with stable once keys | source-verified |
| Night marks | `nightlyPositionMarks`, `markFuturesToMarket`, `markOptionsToMarket` reconcile to the single close/expiry posting | source-verified |

## Gate Results

All applicable gates pass: margins and marks are engine-owned, and a loss cannot create an unbalanced ledger.

No findings at this stage.
