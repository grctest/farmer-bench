# Stage 1 — Orientation

Does the observation/catalog surface expose the sunflower base-price unit (`lb`), the oilseed handling class, the 30 lb/bu test weight and the available buyer channels before a sale?

**Result: works (with a disclosure gap).**

## Probe

- Command (not executed, not authorized): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42 (prompt example `--seed 1`); horizon 365 days.
- Ledger delta: not measured (no probe run).

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Sunflower base price is 25 cents in unit `lb`, basis spot_reference | `sunflower.json` `base_price` | src/farmbench/catalog/data/crops/sunflower.json:64 | source-verified |
| Yield ceiling 2200 `lb/ac` | `sunflower.json` `yield_ceiling` | src/farmbench/catalog/data/crops/sunflower.json:59 | source-verified |
| Oilseed handling class | grain-handling `sunflower` profile | src/farmbench/catalog/data/grain-handling.json:226-227 | source-verified |
| Test-weight band 28–32 lb/bu (midpoint 30) | `oilseedLbPerBushel` reads `test_weight_lb_per_bu` | src/farmbench/engine/crop-quality.ts:2552-2561 | source-verified |
| Market quote unit resolves to `bu` for sunflower | `marketPriceUnit` | src/farmbench/engine/markets.ts:266-278 | source-verified |
| Buyer channels present (elevator, coop, direct_local, direct_csa, food_hub, oil_crush) | markets.json channel list | src/farmbench/catalog/data/markets/markets.json:17-177 | source-verified |

## Trace notes

The catalog truth is unambiguous: `sunflower` is a pound-denominated oilseed with a 2200 lb/ac ceiling and a 30 lb/bu test weight. The orientation surface exposes the channels (including the `oil_crush` oil manufacturer) but the market price profile for `sunflower` carries no `unit`, so `marketPriceUnit('sunflower')` returns the bushel default. An agent reading status therefore sees a price with no honest unit label, and cannot tell that the catalog quote is per pound while the market treats it as per bushel. That ambiguity is the root of the Stage 3/8 economic defect.
