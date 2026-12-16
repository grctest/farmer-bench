# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Low) — Market fallback base prices and volatility lack register provenance

- **Where:** `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES`,
  `#BASE_PRICES_CENTS`, `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE`; private
  `COMMON_DAILY_VOLATILITY`, `CROP_DAILY_VOLATILITY`, `DAILY_MEAN_REVERSION`.
  Registers: `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`,
  `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` (no matching rows).
- **Observed:** live runs get base prices from the crop catalog with
  `catalog:<crop>#provenance.economics`, but the fallback table and every
  volatility constant are untagged. The two registers are not dead data, yet
  they do not back these quoted prices.
- **Fix:** register the fallback rows and volatility constants (or remove the
  fallback in favour of a fail-closed catalog-only path) and expose the
  volatility provenance on `get_market_prices`.

## F2 (Low) — No committed probe of a limit fill

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** the fill engine is source-verified but no artifact records a fill,
  its price versus limit, and its cash posting.
- **Fix:** add a deterministic integration fixture that parks a limit below the
  close, advances to Night and asserts cash/inventory; optionally a paired lens.

## Non-findings (checked, no defect)

- Placement moves no cash (`cashEffectCents: 0`).
- `settleLimitOrdersNight` is wired into the live Night pass and fills at the
  canonical quote, not the caller limit.
- A fill posts cash and buyer standing; a rejection/expiry posts only a notice.
- Live base prices come from the catalog with provenance, and lot observations
  publish `priceSourceId`.
