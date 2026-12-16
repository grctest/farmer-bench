# Seasonal price path — agent-readiness audit

Lens: seeded mean-reverting seasonal price path with pre-harvest and harvest
pulses determines when a sale pays. Persona: an AI agent running one fixed-seed
365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The seeded path, seasonal pulses and engine-quoted
settlement are live and observable, but the volatility/mean-reversion constants
are unregistered code literals and the catalog price domain only supplies base
prices, so the path's dispersion is uncalibrated.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_market_prices` returns the whole market state before any sale. |
| 2 | Seeded daily path | [02-seeded-daily-path.md](02-seeded-daily-path.md) | `stepMarketPrices` is deterministic and mean-reverting on the `markets` stream. |
| 3 | Seasonal factor | [03-seasonal-factor.md](03-seasonal-factor.md) | Gaussian pulses at peak days give +4% pre-harvest and -10% harvest. |
| 4 | Price profile state | [04-price-profile-state.md](04-price-profile-state.md) | Base prices come from the crop catalog; volatility is a literal. |
| 5 | Market system wiring | [05-market-system-wiring.md](05-market-system-wiring.md) | `createMarketSystem` is a live tick system; close is evening-only. |
| 6 | Timing decision | [06-timing-decision.md](06-timing-decision.md) | Agent can read the path and sell at the engine close. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | `sellSpotLot` settles the canonical quote unless the price is state-derived. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Proceeds post to cash/the ledger; no committed pulse-timing artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none — no targeted test or dispatcher probe was
indispensable); **historical** = CHANGELOG/lat.md past change.
