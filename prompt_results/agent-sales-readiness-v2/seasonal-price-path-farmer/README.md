# Prompt: The seasonal-price-path farmer

Audit report for `prompts/sales-prompts/01-seasonal-price-path-farmer.md`, derived from the current tree on 2026-12-28 (source trace plus fixed-seed `--seed 1` dispatcher probes).

## Verdict

**Implemented and verified (2026-12-31).** All findings from the 2026-12-28 audit are now enforced or documented: the seasonal calibration constants (volatility, mean reversion, pulse amplitudes and widths) are catalog-registered provisional rows read by `stepMarketPrices`/`seasonalMarketFactor`; the spot-book payable ceiling is published (`bookValueCentsPerUnit`/`maxPayableCentsPerUnit`) on both `get_spot_quote` and `sell_spot`; the limit-order schema publishes `priceCents` as writable; catalog quote units (`lb`/`cwt`/`t`/`bunch`) flow into `MarketPriceProfile`; `get_market_prices` is `readOnly` with crop scoping; and the out-of-window specialty harvest peaks were moved inside their catalog harvest windows. The audit's F8 date-math premise for corn was corrected (the crop year starts March 1, so corn's day-225 peak sits inside its Sep 20–Nov 10 window). No finding remains partially implemented; ## Implementation status in [findings-and-fixes.md](findings-and-fixes.md) records the files, tests and probes for each.

Original audit verdict (2026-12-28, retained for reference):

**Functional with caveats** — the seeded seasonal price path is live, deterministic, observable and settles real cash and buyer standing through the public tool surface. The clear blockers to a *pure* price-timing strategy are: the volatility/seasonal calibration is unprovenanced code literals; spot proceeds are capped at the stored lot's book value, so closes above the base price cannot be captured; and the limit-order target-price path has a published-schema defect.

- Technical support: all 8 loop stages traced to live callers; 4 of 8 are clean, 4 have a partial/caveat.
- Economic result: `--seed 1` sells settle at the engine quote and move cash, ledger, NAV and buyer standing. A 100 bu corn lot held from the day-225 harvest discount to day 300 realises 46,000c net 45,885c vs 40,300c gross / 40,199c net on day 225 (+5,686c).

## Stage summary

| # | Stage | Outcome | Evidence class |
|---|---|---|---|
| 1 | Orientation | Works — `get_market_prices`, `get_market_offers`, `get_spot_quote`, `get_market_channels`, `get_observation` all expose the quote before sale | `runtime-probed` |
| 2 | Seeded daily path | Works — deterministic, mean-reverting, evening-only, idempotent | `runtime-probed` |
| 3 | Seasonal factor | Works but unprovenanced — pulses reach the close; 4% pre-harvest premium is inside one noise sigma; peak days not catalog-backed | `runtime-probed` + `source-verified` |
| 4 | Price profile state | Partial — base price carries catalog provenance; volatility and peak days are code literals; `catalog/markets.ts` is channels-only | `runtime-probed` + `source-verified` |
| 5 | Market system wiring | Works — `createMarketSystem` is in `createStandardSystems`, stepped nightly, 365 closes recorded | `runtime-probed` |
| 6 | Timing decision | Works with bounds — engine quote settles, but the strongest closes are clipped at book value and the close is struck at end-of-evening | `runtime-probed` |
| 7 | Caller-price rejection | Works — tool rejects `priceCents` with `CALLER_PRICING_IGNORED`; engine ignores non-state-derived prices | `runtime-probed` |
| 8 | Settlement and evidence | Works — cash, ledger, friction, NAV and buyer standing move for real | `runtime-probed` |

## Report contents

- [verification.md](verification.md) — anchors, evidence classes, probe commands and observed output
- [01-orientation.md](01-orientation.md)
- [02-seeded-daily-path.md](02-seeded-daily-path.md)
- [03-seasonal-factor.md](03-seasonal-factor.md)
- [04-price-profile-state.md](04-price-profile-state.md)
- [05-market-system-wiring.md](05-market-system-wiring.md)
- [06-timing-decision.md](06-timing-decision.md)
- [07-caller-price-rejection.md](07-caller-price-rejection.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Method

- Seed: `--seed 1` for every runtime probe.
- Evidence classes: `source-verified` (file/symbol plus live-caller chain) and `runtime-probed` (fixed-seed engine or dispatcher probe with recorded output).
- The existing `probes/` directory was run as-is and not modified.
