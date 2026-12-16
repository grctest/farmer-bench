# Limit order and price provenance — agent-readiness audit

Lens: two documented price surfaces — limit/stop fills and catalog provenance
for base prices — may both be dead. Persona: an AI agent running one fixed-seed
365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Limit orders are live: placement parks intent, the
Night pass fills at the canonical quote and posts cash. Base prices are catalog-
backed in live runs and tagged with `catalog:<crop>#provenance.economics`, but
the code-literal fallback table and the volatility constants are not backed by
either `PROVISIONAL_REGISTER` or `SOURCE_REGISTER`.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Limit tools and price provenance are readable. |
| 2 | Order placement | [02-order-placement.md](02-order-placement.md) | Intent only, no cash at placement. |
| 3 | Fill engine | [03-fill-engine.md](03-fill-engine.md) | Night fill at the canonical quote with real cash. |
| 4 | Base prices | [04-base-prices.md](04-base-prices.md) | Catalog in live runs; literals remain the fallback. |
| 5 | Provenance registers | [05-provenance-registers.md](05-provenance-registers.md) | Registers do not cover market base prices. |
| 6 | Caller-price rejection | [06-caller-price-rejection.md](06-caller-price-rejection.md) | Limit is a threshold, never the fill price. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | A fill posts cash, not just a notice. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real fill; no committed probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
