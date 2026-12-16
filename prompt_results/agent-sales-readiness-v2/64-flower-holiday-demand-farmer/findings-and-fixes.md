# Findings and fixes - flower holiday demand

Severity: Critical / High / Medium / Low, defect class labelled. No runtime probe was executed; seed convention `--seed 1`.

## Medium

### F64-1 - No holiday-specific demand spike; the flower pulse is a generic seasonal curve [advisory-only helper]
- `src/farmbench/engine/markets.ts#seasonalMarketFactor` (`:541-565`) applies a 4% pre-harvest bump and a 10% harvest discount from `preHarvestPeakDay`/`harvestPeakDay`; the flower rows (`:437-448`) use provisional days 45/250 and 130/215, not holidays.
- The peaks and magnitudes are code literals with no catalog provenance; `DEFAULT_PRICE_PROFILES` is labelled provisional (`:334-338`).
- Fix: add holiday windows with per-holiday multipliers to the flower profile, calibrate against a buyer quote, and publish them in the market readout.

## Low

### F64-2 - `marketPrice` silently returns zero for an unknown crop [silent default]
- `markets.ts#marketPrice` (`:645-647`) is `state.pricesCents[marketCrop(crop)] ?? 0`, while its doc comment says it falls back to the reference profile. Several callers then treat zero as "no market".
- Fix: fall back to `state.priceProfiles?.[key]?.basePriceCents ?? 0`, or update the comment and make callers handle zero explicitly.

### F64-3 · Flower profile shape is not catalog-backed
- `createMarketState` (`:484-524`) takes catalog base prices, but the peak days and pulse widths stay in code.
- Fix: move the seasonal shape into the crop catalog economics.

## Passing checks (no finding)

- Seeded evening close is deterministic and once per day (`stepMarketPrices:568-642`).
- Flower profiles exist and drive the quote (`DEFAULT_PRICE_PROFILES:437-448`).
- Catalog base price and provenance reach market state (`createMarketState:484-524`; `scenario.ts:643-649`).
- Daily capacity caps spike capture (`market-channels.ts:933-960`).
- Unsold finished flower goods expire, are written down and blocked (`value-added-processing.ts:625-666`, `:1196-1305`).
- Caller price aliases are ignored (`IGNORED_SALE_PRICE_ARGS`; `market-channels.ts:924-932`).
- Sale settles from the engine quote (`settledLotPriceCents`).
