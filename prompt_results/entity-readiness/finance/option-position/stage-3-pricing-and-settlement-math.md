# Stage 3 — Pricing and settlement math

**Scope.** Verify pricing and settlement are derived from persisted state with integer cents,
bounded inputs and published constants, not a caller label: `shouldExerciseOption` and
`settleOptionPosition` price exercise from the underlying and the premium.

**Outcome:** settlement math is coherent and caller-proof. The **mark/time-value** authoring
formula is wrong and does not reconcile to the quoted premium (F-01, High).

## Evidence matrix

| Property | Source evidence | Result | Evidence class |
|---|---|---|---|
| Premium quote | `options.ts#quoteOptionPremiumCents` (intrinsic + sqrt-of-time, floor at catalog rate) and `#optionPremiumCentsPerUnit` | state-derived, integer cents | source-verified |
| Intrinsic | `options.ts#optionIntrinsicValueCents` — call `max(0, U−K)`, put `max(0, K−U)`, signed by side | bounded, integer | source-verified |
| Time value | `options.ts#optionTimeValueCents` — `round(premium × qty × sqrt(remaining/total) × volatility/100 × sign)` | **defect F-01** | source-verified |
| Mark | `options.ts#optionMarkValueCents` = intrinsic + time value; `#optionNightMark` persists it | persisted mark | source-verified |
| Exercise decision | `options.ts#shouldExerciseOption` (long only; call `U > K`, put `U < K`) and `#optionInTheMoney` | state-derived | source-verified |
| Settlement | `options.ts#settleOptionPosition` — long exercise pays intrinsic (realised = intrinsic − premium); short exercise pays intrinsic (realised = premium + intrinsic); expiry pays nothing (premium already booked) | consistent with open posting | source-verified |
| Incremental cash | `options.ts#optionSettlementCashFlowCents` — expired → 0 settlement delta; exercised long → intrinsic; exercised short → intrinsic; margin release only for short | no premium paid twice | source-verified |
| Expiry predicate | `options.ts#optionExpired` — `year > expiresYear` or same-year `day >= expiresDay` | single authority | source-verified |
| Margin | `options.ts#optionMarginCents` — short `round(strike × qty × margin_pct / 100)`; `#OPTION_MAINTENANCE_MARGIN_RATE = 0.2`; `#optionMarginCallCents` = `max(0, round(U × qty × 20%) − postedMargin)` | bounded; standing not applied (F-02) | source-verified |
| Caller price/exercise | `settle_option` reads `marketPrice(market, position.underlyingCropId)`; caller `underlyingPriceCents`/`exercise` echoed in `ignoredArgs` | caller-proof | source-verified |
| Exchange fee | `markets.ts#postExchangeFee` / `#EXCHANGE_FEE_BPS = 1`, min 1¢, notional = underlying × qty | bounded | source-verified |

## Complete trace — settlement

- **Public tool/action:** `settle_option` — `domain: 'options'`, `action: 'settle'`, `phase: '*'`,
  order 122, `advancedSystemsToolEntries`. Schema:
  `schemaWithExtraArgs('settle_option', 'options', { underlyingPriceCents: { type: 'number' } })`;
  required `['positionId', 'position']`.
- **Availability:** no prerequisite/available predicate → available in every phase from the opening
  state.
- **Handler:** `advanced-systems.ts#settleOptionTool`. Rejects unknown id (`UNKNOWN_POSITION`),
  already-settled (`ALREADY_SETTLED`), and a short before expiry (`PRECONDITION_FAILED`). Then:
  `underlyingPriceCents = marketPrice(...)`; `exercise = optionInTheMoney(...)`; calls
  `settleOptionPosition`; `flows = optionSettlementCashFlowCents(position, settlement)`; posts the
  settlement leg (if non-zero), the short-margin release, and `postExchangeFee` with once-key
  `option-exchange-fee:<id>:settle`; writes `options.positions`, `options.lastTradeYearIndex/Day`,
  `finance.cashCents`.
- **Engine mutation:** `settleOptionPosition` returns the settled position (`status:
  'exercised'|'expired'`, `realizedCents`, `marginCents: 0`); `optionSettlementCashFlowCents` gives
  the delta actually posted (`settlementCashDeltaCents`, `marginReleaseCents`,
  `totalCashDeltaCents`).
- **Night caller:** `financial-lifecycle.ts#advanceFinancialLifecycles` calls the same two helpers
  for every expired open position (stage 4) — one engine settlement authority, `optionExpired` gate.
- **Persisted state / invariants:** position `status/realizedCents/marginCents`, ledger cash, ledger
  `marketing`, ledger `margin`; `assertLedgerBalanced`; `assertOptionsPosition`.
- **Observation:** `get_options` recomputes `intrinsicValueCents`, `markValueCents`, and
  `marginCallCents` from the same helpers; `buildObservation.marketPositions.options` reports
  `pnlCents`, `marginFloorCents`, `daysToExpiry`.

## Defect detail — F-01 (source-derived arithmetic)

`optionPremiumCentsPerUnit` prices a contract as `max(catalogFloor, intrinsic + t0)` where `t0` is the
sqrt-of-time term `round(floor × share × vol/100)`. The stored position then feeds the **whole**
premium back into `optionTimeValueCents`, which multiplies it by `volatilityPct/100` again.

Worked example, `opt-corn-call-dec` (`premium_pct 4`, expiry day 324), strike 400¢, corn at 500¢,
opened day 1, quantity 1,000, standing 50:

- `catalogFloor = round(400 × 4/100) = 16¢`; intrinsic `= 100¢`; quoted premium `= max(16, 100 + 3)
  = 103¢` → paid `103,000¢`.
- Entry mark via `optionMarkValueCents` = `100 + round(103 × 0.20) = 121¢` → `121,000¢`.
- `optionMarkOf` (`market-system.ts`) reports `pnlCents = 121,000 − 103,000 = +18,000¢` on a position
  that has not moved; NAV gains the same `18,000¢` through `openPositionMarkToMarketCents`.

Strike 600¢ (out of the money), same date:

- quoted premium `= max(24, 0 + 5) = 24¢` → paid `24,000¢`; entry mark `= round(24 × 0.20) = 5¢`
  → `5,000¢`; P&L `= −19,000¢` (−79%) on entry.

So a fresh long is marked at ~20% of the premium paid when OTM and above the premium paid when deep
ITM; both are unearned NAV moves produced by the mark formula, not the market. This affects
`get_options`, `buildObservation`, `computeNav` (`openPositionMarkToMarketCents`), and therefore the
covenant `debt_to_nav` test.

## Status

- Evidence class: `source-verified` (arithmetic from source constants); runtime not re-probed.
- Outcome: **partially functional** — settlement/exercise math is caller-proof, but the mark does
  not reconcile to the quoted premium (F-01).
