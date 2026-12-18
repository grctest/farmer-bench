# Stage 4 - Published price

**Question:** does `finishedGoodPriceCentsPerKg` have live callers and set the price the finished-good sale settles from, rather than a caller mark?

**Status: works. The register is a literal, not a catalogued/calibrated price.**

## Probe

```sh
bun probes/flower-probe.ts        # SEED=1
SEED=2 bun probes/flower-probe.ts
```

Seed `1` and seed `2`. Observed at `sell_product` for `processed_bouquet` from a `florist_a` bunch lot: `priceCentsPerKg: 4200`, `revenueCents: 280426` for 66.768 kg. Both seeds produced the identical quote and identical ledger delta (cash -1,596,503; NAV +73,497; inventory -130,000; standing 50 -> 52), which is expected because the register is a constant, not a seeded market quote.

## Source symbols inspected

| Symbol | Live caller chain |
|---|---|
| `finishedGoodPriceCentsPerKg` (`value-added-processing.ts:206`) | `sellFinishedGoodLot` (`tools/registry/markets.ts:169`), `sell_direct` (`market-channels.ts:515`), `get_value_added_status` (`tools/registry/value-added-processing.ts:246`), `buildSalesObservationSlices` (`observe-views.ts:1280`), `valueAddedObservation` (`observe-alerts.ts:2393`) |
| `sellFinishedGoodLot` (`tools/registry/markets.ts:154`) | `sell_product` handler (`:933`), tool registered by `marketsToolEntries` (`:292`) into `TOOL_REGISTRY` |
| `qualityAdjustedPriceCents` (`market-sale-paths.ts:397`) | `sellFinishedGoodLot` (`markets.ts:207`) |
| `sellSpotLot` (`markets.ts:932`) | `sellFinishedGoodLot` (`markets.ts:251`) with `priceIsStateDerived: true` and `authoritativePriceCentsPerUnit = priceCentsPerKg` |
| `settledLotPriceCents` (`market-sale-paths.ts:476`) | `bookValueIsCostBasisOnly` is forced true for `processed_*` (`:556-559`), so the register quote - not the lot book value - is payable |

## What works

- The price the sale settles from is the engine register (`PROCESSING_LINES[...].salePriceCentsPerKg`), grade-adjusted. No caller argument reaches it: the forged probe passed `priceCents`, `priceCentsPerKg` and `priceCentsPerUnit` and received the same 280,426c with `ignoredArgs` naming all three.
- The finished lot's book value is treated as cost basis only at settlement, so it cannot cap the register quote.
- One table is read by the sale, the status tool and both observation surfaces; there is no second flower price path.

## What is broken / missing

1. **The register is a code literal with no catalog, provisional-register or calibration row** (`PROCESSING_LINES`, `:56-196`). It is not discoverable as a product and cannot be calibrated. Nearest owner: `src/farmbench/catalog/products.ts#ProductCatalogSchema` + `src/farmbench/catalog/data/products/*.json` (see `lat.md/catalog-domains.md#Products, markets, and finance`).
2. **The quote unit silently defaults to `bu`.** `marketPriceUnit('processed_bouquet')` returns `DEFAULT_MARKET_PRICE_UNIT` (`markets.ts:301`, `:320-332`) because there is no profile or override. Any consumer that trusts the unit (capacity keys, futures, spot) is wrong by default; the bunch-only and bushel-only gates do not classify a `processed_*` lot.
3. **The sale observation does not publish the settled price** for sub-a grades (`observe-views.ts:1285-1288`) and `get_value_added_status` publishes the unadjusted register (`tools/registry/value-added-processing.ts:267`). The sale, not the readout, is the only place the grade haircut is visible.
4. **A direct channel can pay more than the register** by applying its headline premium on top of it (`market-channels.ts:1192-1196`). That may be intended channel economics, but the register already embeds a retail-style finished-good margin, so the premium is double-counted against the same buyer margin. This is unreachable for flower finished goods today because `sell_direct` rejects them (stage 6).

## Fix

- Add catalog product rows for the flower finished goods with unit `kg`, then a `PROVISIONAL_REGISTER` tag, a `SOURCE_REGISTER` source and a `CALIBRATION_BANDS` entry for each register price.
- Teach `marketPriceUnit` (or a finished-good wrapper) to return the lot's `kg` unit for `processed_*`, instead of the bushel default.
- Publish the grade-adjusted price in every readout that shows the register.
- Decide explicitly whether a direct-channel premium applies on top of a finished-good register; if yes, document it as channel margin, if no, skip the premium for `processed_*`.
