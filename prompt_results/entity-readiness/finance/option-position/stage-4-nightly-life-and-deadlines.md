# Stage 4 — Nightly life and deadlines (option)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Nightly mark | `src/farmbench/engine/market-system.ts#markOptionsToMarket` / `#nightlyPositionMarks` persist mark value and floor from the engine close | Pass |
| Expiry settlement | `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` auto-settles expired positions, exercises ITM ones and emits `OPTION_AUTO_SETTLED` | Pass |
| Margin call | `#postOptionMarginCalls` (market-system) and the lifecycle loop both compute `optionMarginCallCents`; posting margin is added to the position so the second pass nets to zero | Pass |
| Deadline | Position `expiresYearIndex/expiresDay`; settlement on `day >= expiresDay` | Pass |
| Non-destructive miss | Expiry settles at intrinsic/zero; no penalty; margin is released | Pass |

Trace: `markOptionsToMarket`, `postOptionMarginCalls`, `advanceFinancialLifecycles`, `optionExpired`.

Note: a short-option margin call is auto-charged from cash with a notice; there is no separate top-up tool, so a cash-poor farm can go negative and be swept by the operating line. Reported as friction, not a mint.
