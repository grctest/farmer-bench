# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show premium, mark and margin call landing in cash, receivables, NAV or buyer standing, or is the option book cosmetic?

## What is committed

`docs/reference/scripted-year-baseline.json` (committed-artifact; `seeds: ["1","2","3"]`, `scenarioSeed: 1`, `days: 365`):

- **One option probe exists**, in `mechanicScenarios.futures_options_settlement` with `seed: "1"`, `core: true`, `outcome: "completed"`:
  - `toolCodes`: `buy_futures OK`, `close_position OK`, `open_option OK`, `settle_option OK`.
  - `openingNavCents` 35,110,638 → `terminalNavCents` 35,110,635, `profitCents` −3, `ledgerBalanced: true`, `targetAccount: "cash"`, `targetValueFlowCents`: 3,572.
  - The spec in `src/farmbench/runner/scripted.ts#SALES_MECHANIC_SPECS` opens `opt-corn-call-dec`, `side: long`, quantity 1, strike 400, expiry day 300 and settles the same day. There is no `end_phase` between open and settle, so no Night mark and no short margin call are exercised; the NAV flow is not decomposed by tool.
- **The `options-pricing-farmer` counterfactual lens does not trade an option.** In `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS` it is `marketLens('options-pricing-farmer', 'market.corn price', 535, 305, ['option-exercised','option-expired'])`; `#marketLens` stocks a corn lot, transforms the corn price and runs `SALE_STEPS` (a spot sale). The committed entry is `seed: "3"`, `metric: "cash"`, `deltaCents`: 15,950, `pass: true` — a corn-price sensitivity, not option evidence.

## What the code shows for a full season

- Premium and margin are cash: `advanced-systems.ts#openOptionTool` posts premium and short margin to `cash`/`margin`; `#settleOptionTool` and `financial-lifecycle.ts#advanceFinancialLifecycles` post settlement and margin release.
- Margin calls are cash-to-collateral: `market-system.ts#postOptionMarginCalls` debits `margin` and credits `cash`. Because `scoring.ts#collectRawSums` values the whole margin account at par (`futuresMarginAssetCents`), a call is NAV-neutral unless cash is swept into debt (`finance/lending-night.ts#interestAccrualNight`).
- Marks are state-only: `market-system.ts#markOptionsToMarket` persists `markValueCents`, but no NAV bucket reads it (stage 4).
- There is **no terminal settlement** for open options: `scoring.ts#scoreFarmRun` → `computeNav`/`forcedLiquidationBreakdown` have no option bucket, and `terminalSettlementPayout` has no option liquidation. Open options at day 365 are simply ignored.
- No option trade writes buyer standing; `openOptionTool` only *reads* `COUNTERPARTY.processor` standing.

## Exploit consequence (F1)

An agent can open a **short** option late in the season (after the listed expiry has passed, `optionContractExpirySeries` rolls the series to the next year), receive the premium in cash, and finish the season with the position open. NAV rises by the premium (margin is an asset), while the short liability is never counted and never settled. The reverse hurts longs (premium leaves NAV, the option asset is never counted). The existing exploit probes do not cover this: `src/farmbench/validity/exploits.ts#optionImmediateCheck` is arithmetic only (`intrinsic − premium`), and `engine_option_caller_mark` checks caller marks, not terminal open positions.

## Evidence gaps

- No committed reference/run artifact contains an open option position at a terminal state, a short margin call, or an exercised/expired option after a Night mark. I searched the committed JSON run/reference artifacts under `realism/`, `skillstate/`, `prompt_results/` and `frontend_reports/` for option position ids/state and found none; the only option tool calls in the reference year are the seed-1 same-day long scenario above.
- The options premium/margin calibration bands (`src/farmbench/validity/calibration-bands-late.ts#LATE_CALIBRATION_BANDS`, 3–6% premium, 10–22% margin, `confidence: 'low'`) are catalog plausibility checks, not settlement evidence.
- The mechanic scenario's NAV band is `provisional-interim` (`mechanicBands`), not calibrated.

## What a closing proof needs

1. A fixed-seed (`--seed 1`) season probe that opens a short, advances to a Night where maintenance exceeds posted margin, records the `OPTION_MARGIN_CALL` posting and cash/margin balances, then settles at expiry and asserts the final cash equals premium − intrinsic + margin release.
2. A NAV assertion that open long/short option marks are carried (or that open positions are force-settled at terminal), so a late-season short cannot raise the score.
3. An option-trading counterfactual lens (open + mark + settle), replacing or renaming the mislabeled `options-pricing-farmer` spot lens.
