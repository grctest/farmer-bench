# Stage 2 — Premium

This is the persona's named suspect seam and it is confirmed broken: `optionPremiumCentsPerUnit` charges a **flat catalog percentage of the strike** and never looks at the underlying price, intrinsic value, or time value. The flat number still reaches real cash through `open_option`, but it is not the "intrinsic plus time value" premium the strategy depends on. The seed-1 probe makes the mismatch explicit: 20¢/unit paid at a 500¢ strike when corn traded at 460¢ with zero intrinsic value.

## What works

- The premium is engine-derived from a validated catalog contract, not caller-supplied: `open_option` finds the contract by id (`src/farmbench/tools/registry/advanced-systems.ts:588-595`) and calls `optionPremiumTotalCents(contract, strike, quantity)` (`:629-633`), which calls `optionPremiumCentsPerUnit` (`src/farmbench/engine/options.ts:40-49`). There is no `premiumCentsPerUnit` argument in `input-schema-fallbacks.json#tools.open_option`, so an agent cannot inject its own premium.
- The strike is bounds-checked: `validateStrike` (`options.ts:343-356`) requires a safe integer inside `contract.min_strike_cents..max_strike_cents`; quantity must be positive (`:359-364`).
- The resulting premium posts a balanced ledger entry and moves cash: long debits `marketing`/credits `cash`, short debits `cash`/credits `marketing` (`advanced-systems.ts:644-681`), and `finance.cashCents` is rewritten from `accountBalanceCents(ledger,'cash')` (`:702-717`). [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- **F-01 — the premium has no underlying-price link.** `optionPremiumCentsPerUnit` is `Math.max(1, Math.round(strikeCentsPerUnit * contract.premium_pct / 100))` (`options.ts:28-37`). `optionIntrinsicValueCents` (`:117-134`) and `optionTimeValueCents` (`:137-170`) are **not** called here; they only appear in the read-only mark and settlement paths. [[lat.md/enterprise-economics#Options and negotiation]] says "Option value splits into intrinsic and time value", but the price the agent pays at open does not.
- **Probe-confirmed mismatch:** seed 1, `open_option` `{contractId:'opt-corn-call-dec', side:'long', quantity:1000, strikeCentsPerUnit:500, expiresDay:320}` returned `premiumCentsPerUnit: 20`, `premiumCents: 20000` (4% of 500), while `get_market_prices` had corn at 460 and `get_options` reported `intrinsicValueCents: 0`, `markValueCents: 4000`. The agent pays 20,000¢ for a claim the engine marks at 4,000¢.
- **The schedule is deliberately provisional.** All four contracts carry `premium_pct` 4–5 and `provenance { source:'estimate', confidence:'low' }` (`src/farmbench/catalog/data/options/contracts.json`); `PROVISIONAL_REGISTER` calls it "an internal options model, not an exchange quote" (`src/farmbench/catalog/provisional.ts:386-393`), and `SOURCE_REGISTER` gives `confidence:'low'`, `url:null`, `tolerancePct:50` (`src/farmbench/catalog/source-register.ts:577-589`). [[lat.md/validity#Calibration and performance]]
- `contract_size` (5000 bu in the catalog) is never read by the engine, so `quantity` silently defines exposure with no contract multiplier — a second reason the quoted premium does not behave like a real option price.

## How to fix

- Re-price the premium from a state-derived underlying quote: pass `underlyingPriceCents = marketPrice(state.market ?? createMarketState(), position.underlyingCropId)` into a new `quoteOptionPremiumCents(contract, strike, underlying, daysRemaining, volatilityPct)` that returns `optionIntrinsicValueCents(...) + optionTimeValueCents(...)` clamped to ≥1¢, and call it in both `openOptionPosition` and `open_option`'s `optionPremiumTotalCents` path so the paid premium and stored `premiumCentsPerUnit` agree.
- Retire or alias the flat `strike × premium_pct` schedule as a fallback band only, and update [[lat.md/enterprise-economics#Options and negotiation]] and the provisional register with the new intrinsic-plus-time definition; add a seed-1 regression test asserting premium tracks a rising underlying and a nearer expiry.
- Use `contract_size` as an explicit multiplier (or remove it from the schema) so quoted per-unit and total premium are unambiguous.

## Evidence

Seed-1 probe (premium 20¢/unit, market 460¢, intrinsic 0, mark 4¢) recorded in the folder README and [stage 8](stage-8-settlement-and-evidence.md). Source-verified: `options.ts:28-49,117-170,343-364`; `advanced-systems.ts:588-595,629-717`; `catalog/data/options/contracts.json`; `catalog/provisional.ts:386-402`; `catalog/source-register.ts:577-603`.
