# 02 — Premium

## Question

Does `optionPremiumCentsPerUnit` compute intrinsic plus time value, or just a flat catalog premium (the named suspect seam)?

## Docs contract

- `lat.md/enterprise-economics.md#Options and negotiation` — the two-argument `optionPremiumCentsPerUnit` is the published catalog floor (`strike × premium_pct`); adding an engine close and days-to-expiry routes through `quoteOptionPremiumCents`, which adds intrinsic value plus sqrt-of-time value and floors at the catalog rate. Caller marks never enter.
- `lat.md/catalog-domains.md#Water, sensors, and contracts` — the catalog supplies `premium_pct`/`margin_pct`/strike bounds.
- `lat.md/events-markets.md#Contracts and futures` — each traded option side pays the 1 bps exchange fee once.

## Source verify

- `src/farmbench/engine/options.ts#quoteOptionPremiumCents` (lines 66-123): `intrinsic = max(0, underlying - strike)` for calls / `max(0, strike - underlying)` for puts; `timeValue = optionTimeValueCents(unit position built from catalogFloor, ...)`; `premium = max(catalogFloor, round(intrinsic + timeValue))`; then `standingPriceFactor(standingScore)` (±10% by reputation).
- `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` (lines 139-166): when `underlyingPriceCents` or `daysRemaining` is absent it returns the catalog floor; when both are supplied it delegates to `quoteOptionPremiumCents`.
- `src/farmbench/engine/options.ts#openOptionPosition` (lines 234-297) passes `input.underlyingPriceCents` and `daysRemaining` from the listed series, so the live path is the intrinsic-plus-time branch.
- `src/farmbench/tools/registry/advanced-systems.ts#open_option` reads `marketPrice(market, contract.underlying_crop_id)` before calling `openOptionPosition` (lines 1078-1160) — the close is engine state, not a caller value.
- `src/farmbench/engine/markets.ts#exchangeFeeCents` / `#postExchangeFee` charge the fee once per open/settle side.

## Probe evidence (`seed: '1'`)

- Opening corn spot = 460c; corn Dec call strike 400: `OPEN_LONG.premiumCentsPerUnit = 63` = 60c intrinsic + 3c time value, floored at the 16c catalog rate (`OPEN_LONG.intrinsicPerUnit` = 60, `catalogFloorCentsPerUnit` = 16). A caller-supplied `underlyingPriceCents: 1` was ignored and echoed (`ignoredArgs: ["underlyingPriceCents"]`).
- `OPEN_LONG.premiumCents` = 6300 for 100 units; `feeCents` = 5 (1 bps of 46,000c notional, minimum 1c); `stateHashChanged: true`; cash fell by the premium plus fee.
- `OPEN_SHORT.premiumCents` = 6300, `marginCents` = 6000 (400 × 100 × 15%), `feeCents` = 5; `underlyingPriceCents`, `volatilityPct`, `exercise` caller values were ignored and echoed.
- `OPEN_FORGED_PRICE_PROPS`: caller `premiumCentsPerUnit`, `markPriceCents`, `priceCents` are rejected by the closed schema with `VALIDATION_ERROR`.
- `get_options` confirms the premium field (`premiumCentsPerUnit: 63`) on the persisted position.

## Verdict

**Works at open — the suspect seam is not a flat catalog premium on the live path.** `open_option` prices intrinsic + square-root time value from the engine close and uses the catalog rate only as a floor. The catalog floor is correctly exposed as the standalone `optionCatalogPremiumCentsPerUnit`.

Remaining gaps:
- A pre-trade live quote is unreachable (F-01), so the agent cannot know the 63c price before opening.
- The mark immediately values the same position at 72.6c/unit instead of 63c because the mark uses a different time-value base (F-02). The entry premium and the entry mark disagree by 960c on a 100-unit long.

## Fix

- F-01: make the `get_option_contracts` quote use the same engine close and resolved days as `open_option`.
- F-02: unify the time-value base and term between `quoteOptionPremiumCents` and `optionTimeValueCents` / `optionMarkValueCents` so the entry premium equals the entry mark.
- F-05: drop or echo accepted-but-unused option arguments (e.g. `daysRemaining` on `open_option`).
