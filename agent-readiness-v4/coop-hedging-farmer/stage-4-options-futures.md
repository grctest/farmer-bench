# Stage 4 — Options and futures

**Current state: works.**

`open_option`/`settle_option` price premium, intrinsic and time value and apply the exercise decision (`src/farmbench/engine/options.ts`); `optionMarginCallCents` is wired into the Night options lifecycle (`src/farmbench/engine/financial-lifecycle.ts:157-188`, CH-15 FIXED). `buy_futures`/`close_position` apply initial/maintenance margin, P&L and forced liquidation; a shared balanced `futuresSettlementEntries` posting covers both voluntary close and Night liquidation (CH-4/CH-5 FIXED; 4% maintenance floor at `src/farmbench/engine/markets.ts:49`). Source-verified, runtime not re-probed.
