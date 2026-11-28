# Stage 2 — Premium — options-pricing farmer

**Status: FIXED seam, with a stored-vs-paid standing mismatch.**

## What works
- `optionCatalogPremiumCentsPerUnit` (`engine/options.ts:47-57`) is the documented flat floor (`strike × premium_pct`); `quoteOptionPremiumCents` (`:64-115`) adds intrinsic value at the engine close plus sqrt-of-time value and floors at the catalog rate. `optionPremiumCentsPerUnit` (`:136-161`) routes to the full quote when close/days are supplied. (**source-verified**)
- `standingPriceFactor` (`:122-128`) widens/tightens the quote by up to ±10% from persisted reputation; neutral 50 is exactly 1.0. (**source-verified**)
- Probe: flat 25c vs live in-the-money 202c at strike 500 / underlying 700 / 90 days. (**runtime-probed**)
- Design anchor: `lat.md/enterprise-economics.md#Enterprise economics#Options and negotiation` (two-arg catalog floor, engine-close quote, caller marks never enter). (**source-verified**)

## Broken / missing
- `openOptionPosition` (`options.ts:201-218`) calls `optionPremiumCentsPerUnit` without a `standingScore`, so the persisted `premiumCentsPerUnit` excludes the factor that `open_option` applies to cash (`advanced-systems.ts:753-761` uses `getReputationScore`). The risk book and ledger disagree. (**source-verified**)

## Fix
- Pass the same `getReputationScore(state, COUNTERPARTY.processor)` into `openOptionPosition`, or persist the actually paid premium so marks/time value use one basis.

## Evidence
- `engine/options.ts#optionPremiumCentsPerUnit`, `#quoteOptionPremiumCents`, `#standingPriceFactor`, `#openOptionPosition`; `tools/registry/advanced-systems.ts#openOptionTool` cash path.
