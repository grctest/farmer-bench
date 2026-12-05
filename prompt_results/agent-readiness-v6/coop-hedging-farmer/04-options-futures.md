# 21.4 Options and futures — premiums, margin, exercise/expiry, liquidation
Header: seed `1` (label only) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Step | Tool/engine | Evidence | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| Open option | `open_option` advanced-systems.ts:701 | catalog premium `optionPremiumCentsPerUnit:137` (options.ts), strike validated (`validateStrike:537`); premium+short margin post at open (lat in optionSettlementCashFlowCents doc :469-471) | source-verified | ✓ |
| Mark/exercise | `optionIntrinsicValueCents:264` signed by side, `optionTimeValueCents:284`, `shouldExerciseOption:381` (long ITM only) | source-verified | ✓ |
| Settle option | `settle_option` advanced-systems.ts:882 → `settleOptionPosition:392`; Night auto-settle `advanceFinancialLifecycles:59` (financial-lifecycle.ts) via `finance/lifecycle-night.ts:39`, expiry-only map (:80-93), cash via `optionSettlementCashFlowCents:473` (expiry returns no premium twice; short exercised = intrinsic+premium−premium already held) | source-verified | ✓ balanced |
| Buy futures | `buy_futures` markets.ts:926 | initial margin `FUTURES_INITIAL_MARGIN_RATE=0.08` (markets.ts:95) | source-verified | ✓ |
| Close futures | `close_position` markets.ts:1069 | `futuresSettlementEntries:1052` (market-system) both manual (:1786) and forced (:1256) | source-verified | ✓ |
| Margin cure | Night `enforceFuturesMaintenance:1195` in market-system (:434); below floor → deadline +3d (`FUTURES_MARGIN_CURE_DAYS=3`:1114) + notice enabling `deposit_futures_margin` (:1248); tool `deposit_futures_margin` markets.ts:1146 → `depositFuturesMargin:1118` validates cash/safe-int (:1140-1146) | source-verified | **Partial ✗ F21-01: deposit clears deadline unconditionally (:1167-1172)** |
| NAV | margin account + unrealized marks in market system; positions in `state.market` (depositFuturesMargin:1184) | source-verified (mechanism) | ✓ mechanism |

Expiry deadlines observable via finance deadlines (finance.ts:242-246). Losses beyond margin: forced liquidation posts `futuresSettlementEntries(margin, unrealized)` (:1256) — if unrealized < −margin the entry set must include a payable leg (function body not fully read; no claim beyond its two call sites agreeing). **Verdict: Partial (F21-01).**
