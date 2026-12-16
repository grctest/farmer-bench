# Findings and fixes - oilseed sunflower buyer

Severity: Critical / High / Medium / Low, defect class labelled. No runtime probe was executed; seed convention `--seed 1`.

## Low

### F65-1 - Pound-basis profile is a low-confidence fallback literal [silent default]
- `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES.sunflower` (`:375-379`) sets 25 c/lb with a comment about the 30 lb/bu basis, and `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:467-474`) marks the fallback `confidence: 'low'`. Live runs override the base price from the catalog, but the peak days stay literal.
- Fix: move the sunflower seasonal shape into the crop catalog economics and keep the literal only as a documented fallback.

### F65-2 - Oil-crush buyer has no oil-specific terms
- `src/farmbench/catalog/data/markets/markets.json` (`oil_crush`) is a generic direct channel with a premium percentage and shared daily capacity; `market-channels.ts` applies `channelPremiumPct` and `directCapacityRemaining` identically to every direct buyer.
- Fix: if the oil manufacturer is meant to price on crush margin or have its own capacity, add those fields; otherwise document that it is a plain direct buyer.

## Passing checks (no finding)

- Sunflower is pound-denominated through harvest, zones and drying (`crop-completion-harvest.ts:682`, `:1009`; `crop-zone-commit.ts:387`; `drying.ts:730`; `crop-quality.ts#oilseedLbPerBushel:2605`).
- The oil-crush channel is wired with `unit_by_crop: sunflower: lb` (`markets.json`).
- Bunch and pound channels cannot cross-price: per-crop unit resolution plus `UNIT_MISMATCH_CODE` and the flower/non-flower guard (`market-channels.ts:594-666`).
- Test-weight grading uses the sunflower band, not a grain floor (`crop-quality.ts:2727-2750`).
- Caller price/unit aliases are ignored (`IGNORED_SALE_PRICE_ARGS`; `market-channels.ts:924-932`).
- The sale settles from the engine quote (`settledLotPriceCents`).
