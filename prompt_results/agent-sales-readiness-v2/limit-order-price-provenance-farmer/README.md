# Limit-order price provenance farmer

Lens: two documented price surfaces - limit/stop fills and catalog provenance for base prices - may both be dead.

- **Overall verdict: Partially functional**
- **Technical support result: Partially functional.** The limit-order fill engine is live at Night and settles real cash; base prices are catalog-backed in a live run (the code literals are only fallbacks). The named seams are only partly true: placement is intent-only by design, but there is a real fill engine. Gaps: no order-year rollover, no cancel tool, and the fallback literals are not registered.
- **Economic result: Partly verified.** A fill posts cash through the same lot-sale path as spot; the full-season economic outcome is **not verified** (no probe). The only committed limit scenario cannot fill.

Enhancement pass: original verdict **Partially functional -> enhanced verdict Partially functional** (unchanged). Counts: 5 confirmed, 1 corrected, 0 invalidated, 2 new findings (see [findings-and-fixes.md](findings-and-fixes.md)).

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime behaviour is **not re-probed**.

## Stage documents

| Stage | Document | Short verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Orders and price provenance exposed |
| 2 Order placement | [stage-2-order-placement.md](stage-2-order-placement.md) | Intent-only by design; no cash |
| 3 Fill engine | [stage-3-fill-engine.md](stage-3-fill-engine.md) | Real Night fill; year-rollover bug |
| 4 Base prices | [stage-4-base-prices.md](stage-4-base-prices.md) | Catalog-backed with literal fallback |
| 5 Provenance registers | [stage-5-provenance-registers.md](stage-5-provenance-registers.md) | Registers do not back base prices |
| 6 Caller-price rejection | [stage-6-caller-price-rejection.md](stage-6-caller-price-rejection.md) | Limit is a threshold; fill uses quote |
| 7 Settlement | [stage-7-settlement.md](stage-7-settlement.md) | Fill posts real cash |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | 365-day fill value not verifiable |

## Other files

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Primary source anchors

- `src/farmbench/tools/registry/markets.ts#place_limit_order`
- `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`
- `src/farmbench/engine/markets.ts#BASE_PRICES_CENTS`, `#DEFAULT_PRICE_PROFILES`, `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE`
- `src/farmbench/engine/scenario.ts` (catalog base prices)
- `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`, `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER`
