# Stage 2 — Premium

The pivotal question from the prompt is whether `optionPremiumCentsPerUnit` is a flat catalog percentage or a real intrinsic-plus-time quote. In the current source it is a **real quote**: supplying the engine close and days-to-expiry routes through `quoteOptionPremiumCents`, and the live `open_option` path passes both. This reverses the v1 finding; the premium that reaches cash now responds to the underlying.

## What works

- `optionCatalogPremiumCentsPerUnit` (`src/farmbench/engine/options.ts:48-57`) computes the documented floor `max(1, round(strike × premium_pct / 100))`.
- `quoteOptionPremiumCents` (`:64-106`) adds intrinsic value for calls/puts (`:84-87`) to a sqrt-time component (`:91-104`) and returns `max(catalogFloor, round(intrinsic + timeValue))` (`:105`). It validates finite non-negative underlying and days (`:75-83`).
- `optionPremiumCentsPerUnit` (`:114-131`) keeps the two-argument catalog fallback but calls the quote when `underlyingPriceCents` and `daysRemaining` are supplied; `optionPremiumTotalCents` (`:134-151`) feeds `open_option`.
- The live chain is `open_option` (`src/farmbench/tools/registry/advanced-systems.ts:568-748`): it derives `underlyingPriceCents` from `marketPrice` (`:586-590`), computes `daysRemaining` (`:598-603`), calls `openOptionPosition` (`:607-624`) and `optionPremiumTotalCents` (`:627-633`), and posts balanced ledger entries to `cash`/`marketing` (`:650-717`). [[lat.md/enterprise-economics#Options and negotiation]]
- The agent-facing result reports `premiumCents`, `premiumCentsPerUnit`, `daysRemaining` and `priceSource: 'engine_close'` (`advanced-systems.ts:735-743`).

## What is broken or missing for an AI agent

- The catalog floor still dominates when the quote is small, so a deep out-of-the-money short-dated option can pay the flat floor rather than a decaying quote; this is documented behaviour, not a defect, but an agent cannot see the floor separately from the realized premium in the tool result.
- **F-03 (shared with stage 1):** strike choice inside the catalog band changes premium materially, but without a contract-discovery tool the agent cannot see the band before choosing.

## How to fix

- Echo `catalogFloorCents` alongside the realized quote in `open_option` data so an agent can tell whether intrinsic/time value or the floor set the price.
- Pair the premium fix with the `get_option_contracts` tool from stage 1 so strike selection is informed.

## Evidence

Source-verified: `options.ts:48-57,64-106,114-151,180-186`; `advanced-systems.ts:568-624,627-743`; `markets.ts:91-102`. Runtime probe unavailable (EIO), see folder README.
