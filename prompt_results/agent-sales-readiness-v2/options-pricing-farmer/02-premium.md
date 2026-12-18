# Stage 2 — Premium

Question: does `optionPremiumCentsPerUnit` compute intrinsic plus time value, or just a flat catalog premium (the named suspect seam)?

## What the docs say

- `lat.md/enterprise-economics.md` (Options and negotiation): the two-argument `optionPremiumCentsPerUnit` is the published catalog floor (`strike × premium_pct`); adding an engine close and days-to-expiry routes through `quoteOptionPremiumCents`, which adds intrinsic plus sqrt-of-time value and floors at the catalog rate. Caller marks never enter.

## What the code does

`src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` has two branches:

- **Flat fallback** (`underlyingPriceCents === undefined || daysRemaining === undefined`): returns `max(1, round(optionCatalogPremiumCentsPerUnit(contract, strike) × standingPriceFactor(standingScore)))`. `optionCatalogPremiumCentsPerUnit` is `max(1, round(strike × premium_pct / 100))`.
- **Live branch**: delegates to `#quoteOptionPremiumCents`, which computes intrinsic from `contract.kind` (`max(0, underlying - strike)` for calls, `max(0, strike - underlying)` for puts), adds `#optionTimeValueCents`, takes `max(catalogFloor, round(intrinsic + timeValue))`, then applies `#standingPriceFactor`.

Live caller chain (source-verified): `src/farmbench/tools/registry/advanced-systems.ts#openOptionTool` → `src/farmbench/engine/options.ts#openOptionPosition` → `optionPremiumCentsPerUnit(contract, strike, underlyingPriceCents, daysRemaining, input.volatilityPct, input.standingScore)`. `underlyingPriceCents` comes from `marketPrice(market, contract.underlying_crop_id)` (engine close, never the caller) and `daysRemaining` from the capped listed series. `openOptionTool` never passes `volatilityPct` (it is echoed in `ignoredArgs`), so the default 20% applies.

## Probe (function-probed, bun, no simulation)

Using a probe contract `{call, premium_pct:4, margin_pct:15}`:

| Call | Result |
|---|---|
| `optionPremiumCentsPerUnit(contract, 500)` (flat) | `20` |
| `optionPremiumCentsPerUnit(contract, 500, 550, 90)` | `52` (intrinsic 50 + time 2) |
| `optionPremiumCentsPerUnit(contract, 500, 450, 90)` | `20` (OTM floored at catalog) |

## Assessment

- **Pass for the live open path**: the named suspect seam is not flat when the engine supplies the close and days remaining; intrinsic and time value both appear and the catalog floor holds.
- **Gap**: the short form still returns a quote-shaped flat number with no intrinsic (see findings F12). `get_option_contracts` calls `optionCatalogPremiumCentsPerUnit` directly; the only other consumer of the flat branch would be `optionPremiumTotalCents`, which is uncalled (F11), and `openOptionTool` always supplies the engine close, so no live trade path reaches it. The orientation readout is flat by construction because its live-quote inputs are unreachable through the provider schema (stage 1).
- **Gap**: standing is taken from `COUNTERPARTY.processor` (`openOptionTool`), not a broker/options counterparty; `lat.md` describes it as broker standing (F9).
