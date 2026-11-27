# Oilseed sunflower buyer — agentic readiness audit (v2)

Audit of one narrow lens: `sunflower` is an oilseed sold in pounds to oil manufacturers while `sunflower_flowers` bunches are a separate florist channel; the two units and outlets must not leak. Home life, pollination and honey are out of scope.

## Scope and method

- Grounded in `lat.md/catalog-domains#Products, markets, and finance`, `lat.md/marketing-channels#Direct channels`, `lat.md/enterprise-economics#Chains and sale paths`, `lat.md/core-primitives#Units`, `lat.md/crops#Crops and soil#Crop quality and rotation memory`, `lat.md/flowers#Markets and settlement`, `lat.md/simulation#Phase clock`, `lat.md/validity#Exploits, metamorphic, and counterfactual`, and root `README.md`.
- Caller chains source-verified over 601 TS files; catalog JSON read directly. The `--seed 1` CLI probe was attempted five times and blocked each time by injected `EIO`; no ledger delta observed or claimed.

## Verdict

**Unit isolation works, but the oil buyer price is miscalibrated.** The prompt's suspected "no oil manufacturer channel and no `sunflower_flowers` product" is false: `oil_crush` is a lb-denominated direct channel and `sunflower_flowers` is a catalog flower crop. The real defect is price authority: the market bushel quote (2,000c/bu) converted at 30 lb/bu pays ~67–69c/lb, roughly 2.7× the catalog 25c/lb and the RMA 750c/bu basis; generic direct channels with no declared unit can bypass the conversion entirely.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Catalog lb unit, oilseed class, test weight and buyers observable. |
| 2. Oilseed lot units | [stage-2-oilseed-lot-units.md](stage-2-oilseed-lot-units.md) | Harvest books lb lots; `oilseedLbPerBushel` has live callers. |
| 3. Oil-manufacturer buyer | [stage-3-oil-buyer.md](stage-3-oil-buyer.md) | `oil_crush` exists, but pays ~2.7× the catalog ¢/lb reference. |
| 4. Unit leakage guard | [stage-4-unit-leakage.md](stage-4-unit-leakage.md) | Ornamentals rejected from oil channels; generic channels lack unit declaration. |
| 5. Grade truth | [stage-5-grade-truth.md](stage-5-grade-truth.md) | Lot grade prices the sale; no ornamental grade applied. |
| 6. Caller-price rejection | [stage-6-caller-price.md](stage-6-caller-price.md) | Caller price/unit keys ignored. |
| 7. Catalog and tool wiring | [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | Crop, channels and flower product loaded; price tables conflict. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash path real; proxy lens only. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05. |

## Cross-cutting facts

- `catalog/data/crops/sunflower.json`: `base_price = {amount_cents: 25, unit: 'lb'}`, `yield_ceiling = 2200 lb/ac`, provenance `estimate/low`. `catalog/data/crops/sunflower_flowers.json`: `base_price = 900c/bunch`, `category: 'flowers'`.
- `engine/markets.ts:280-284` sets sunflower `DEFAULT_PRICE_PROFILES` base 2,000c/**bu**; `engine/calibrated-finance.ts:179-182` sets RMA projected/harvest price 750c/bu = 25c/lb × 30.
- `catalog/data/grain-handling.json` sunflower `test_weight_lb_per_bu: {min: 28, max: 32}`, so `oilseedLbPerBushel` (`engine/crop-quality.ts:1726-1735`) returns 30.
- `oil_crush` channel (`catalog/data/markets/markets.json`): `capacity_unit: 'lb'`, `unit_by_crop: {sunflower: 'lb'}`, premium 4%, 500,000 lb/day.
- Conversion at `tools/registry/market-channels.ts:895-907`: `2000 / 30 ≈ 67c/lb`, then `directSalePriceCents` adds 4% → ~69c/lb.
- Unit gate: `market-channels.ts:466-535` rejects a named lot whose unit differs from the channel's declared/derived unit and rejects ornamental lots in non-flower channels.
- Registered lens: `proxyLens(marketLens('65-oilseed-sunflower-buyer-farmer', 'sunflower oil manufacturer quote (priced proxy)', 560, 300))` at `runner/lifecycle-drivers-environmental.ts:1513-1520`.
