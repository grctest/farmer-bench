# Stage 3 — Time value

`optionTimeValueCents` now uses a genuine square-root-of-time factor and has two live callers: the nightly mark and the opening quote. Theta is therefore both observable (in the persisted mark) and realized in the premium paid at open. This closes v1 F-01/F-07 in substance; the residual caveat is that the quote reuses the helper on a synthetic unit long position.

## What works

- `optionTimeValueCents` (`src/farmbench/engine/options.ts:250-283`) computes `totalDays` from open→expiry (`:265-269`), `remaining` from the mark date (`:270-273`) and `timeShare = Math.sqrt(remaining / totalDays)` (`:274`), multiplying by premium × quantity × volatility with a short-position sign flip (`:275-282`).
- Caller 1 — nightly mark: `optionMarkValueCents` (`:286-296`) sums intrinsic (`:230-247`) and time value; `optionNightMark` (`:314-334`) persists it and `markOptionsToMarket` (`src/farmbench/engine/market-system.ts:1132-1158`, called at `:255`) writes it for every open position.
- Caller 2 — opening quote: `quoteOptionPremiumCents` (`:64-106`) constructs a synthetic unit long position with `premiumCentsPerUnit = catalogFloor` and passes `day = max(1, 365 − daysRemaining)`, so `timeShare = sqrt(daysRemaining / 365)` (`:91-104`). [[lat.md/enterprise-economics#Options and negotiation]]
- `structuredMarketingPayoffCents` (`:480-492`) is no longer dead: it has a live caller in the deferred/min-price settlement tool (`src/farmbench/tools/registry/advanced-systems.ts:1020`).

## What is broken or missing for an AI agent

- The synthetic long position in `quoteOptionPremiumCents` ignores the actual side and quantity when shaping theta; a short position's time value at open is built from a long unit and then only its sign is flipped at mark time. The two callers agree numerically today but through different constructions, which can drift if either helper changes.
- There is no agent-visible theta figure: `open_option` reports `daysRemaining` and premium but not the split into intrinsic versus time value, so an agent cannot verify the valuation thesis from the tool result alone.

## How to fix

- Return `{ intrinsicCents, timeValueCents, catalogFloorCents }` from `quoteOptionPremiumCents` (or a sibling helper) and echo them in `open_option` data and the `SalesMarketPositions.options` row.
- Use one shared time-value primitive for both open and mark, parameterised by side and quantity, so theta cannot diverge between the two paths.

## Evidence

Source-verified: `options.ts:64-106,230-247,250-296,314-334,480-492`; `market-system.ts:1132-1158,255`; `advanced-systems.ts:1020`. Runtime probe unavailable (EIO), see folder README.
