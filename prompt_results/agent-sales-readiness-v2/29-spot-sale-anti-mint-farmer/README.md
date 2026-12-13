# 29 - Spot-sale anti-mint farmer

Lens: caller-supplied prices are rejected and the engine quote rules, so no path may mint cash.

**Verdict: works.** `sellSpotLot` never settles a raw caller price: without an engine-derived flag it always uses the canonical lot quote, and the `sell_spot` handler rejects caller price fields before settlement. The gaps are a dead price helper, a latent bypass parameter, and bounded caller influence on two non-spot-style outlets.

## Method

Source-only audit. No runtime probe, no dispatcher run, no full test/check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed". Docs read: `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `README.md`.

## Documents

| # | Stage | Document |
|---|-------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) |
| 3 | Parameter rejection | [03-parameter-rejection.md](03-parameter-rejection.md) |
| 4 | Engine quote | [04-engine-quote.md](04-engine-quote.md) |
| 5 | Friction | [05-friction.md](05-friction.md) |
| 6 | Livestock price aliases | [06-livestock-price-aliases.md](06-livestock-price-aliases.md) |
| 7 | No-mint invariant | [07-no-mint-invariant.md](07-no-mint-invariant.md) |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Scorecard

| Stage | Exposed | Reachable | Functional |
|-------|---------|-----------|------------|
| 1 Orientation | yes (lots, grade, quote) | yes | yes |
| 2 Tool exposure | yes (`sell_spot`) | yes | yes |
| 3 Parameter rejection | yes | yes | yes - `INVALID_SALE`, no enabling tool |
| 4 Engine quote | yes | yes | yes - `sellSpotLot` ignores caller price; named wrapper dead |
| 5 Friction | yes | yes | yes - posted to cash |
| 6 Livestock aliases | yes | yes | yes - `PRODUCT_PRICE_ARGS` rejected |
| 7 No-mint invariant | yes | yes | yes on spot; latent bypass param |
| 8 Settlement/evidence | partial | yes | cash reconciles; no per-sale price provenance block |

## Severity summary

- High: 0
- Medium: 3
- Low: 3

See [findings-and-fixes.md](findings-and-fixes.md).
