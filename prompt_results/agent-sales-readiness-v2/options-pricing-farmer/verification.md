# Verification - options pricing

## Fixed evidence setup

- Seed: 42. Ruleset: current single mode. Scenario: "standard diversified farm". Horizon: 365 days.
- Runtime behaviour: **not re-probed**; no dispatcher probe was authorised.

## Verified in current source

- Premium = `max(catalogFloor, intrinsic + sqrt-time value) * standingFactor`: `src/farmbench/engine/options.ts:65-162`.
- Square-root time value: `options.ts:284-317`; mark: `:320-330`.
- Open path uses the live underlying and days remaining: `src/farmbench/tools/registry/advanced-systems.ts:730-773`; `options.ts:201-261`.
- Premium/margin posting and cash gate: `advanced-systems.ts:781-849`.
- Night mark: `src/farmbench/engine/market-system.ts:1853-1880` (called `:444`).
- Margin-call helper and posting: `options.ts:501-520`; `market-system.ts:1888-1947`.
- Second margin pass and expiry auto-settlement: `src/farmbench/engine/financial-lifecycle.ts:77-208`.
- Settle route, caller-price rejection and margin release: `advanced-systems.ts:880-1035`; `options.ts:392-498`.
- System order (market before finance): `src/farmbench/engine/systems.ts:207-229`.

## Could not verify

- Any 365-day cash/NAV outcome for a short option.
- Live dispatcher reachability of `open_option`/`settle_option` (registration and phase only).
- Whether a real run ever triggers the margin-call path (config-dependent).

## Queries used (rg patterns)

`optionPremiumCentsPerUnit|optionTimeValueCents|optionMarkValueCents|optionMarginCallCents|settleOptionPosition|open_option|settle_option`, `optionPremiumTotalCents`, `createMarketSystem|createFinanceSystem`, `markOptionsToMarket|postOptionMarginCalls|optionNightMark`.

## Evidence-class summary

- source-verified: all stage verdicts and F11-01..F11-07.
- committed-artifact: the scripted option scenario (not rechecked).
- runtime-probed: none.

## Overall verdict

**Partially functional.** Premium, time value, marking, routing and caller-price rejection are real. Short-option risk is the weak seam: margin ignores the liability, there is no liquidation, and settlement can overdraw cash. The full-season economic result is **not verified**.
