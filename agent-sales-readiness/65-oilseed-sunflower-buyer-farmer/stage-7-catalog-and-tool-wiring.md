# Stage 7 — Catalog and tool wiring

The `sunflower` crop record, oilseed handling profile and any ornamental `sunflower_flowers` product must load and route. The oilseed side is wired; the florist side is entirely absent.

## What works

- `catalog/data/crops/sunflower.json` is a validated crop record with `base_price` 25¢/lb (`sunflower.json:64-68`) and provenance (`provenance.economics` at `:99-102`). `catalog/schemas.ts#CROP_IDS` includes `sunflower` (`lat.md/catalog-domains.md:11`).
- `catalog/data/grain-handling.json:226-245` supplies the oilseed handling class and test-weight band consumed by `oilseedLbPerBushel` (`crop-quality.ts:1589-1598`).
- `SPECIALTY_PROGRAMME_TERMS.sunflower_oil` (`specialty-contracts.ts:757-780`) is a published premium programme; `specialtyMarketToolEntries` (`markets-specialty.ts:368`) routes sign/file/sample/settle tools through `tools/registry.ts:163`.
- `sunflower` appears in five market channels (`markets.json:15,41,57,71,100`), so elevator/coop/direct sale tools route it (`market-channels.ts:92,290`, `registry.ts:164`).

## What is broken or missing for an AI agent

- **No oil-manufacturer channel** in `markets.json:4-115`; the nearest owner is `spot_elevator` (`:5-31`) or `direct_local` (`:54-63`), neither of which quotes ¢/lb.
- **No `sunflower_flowers` product or crop id** anywhere; the keyword sweep finds zero flower/ornamental/bunch strings in source and catalog.
- No `bunch` unit in `core/units.ts:13-19`; no ornamental base price or volatility profile in `markets.ts:181-274`.
- `isOilseedWeightLot` (`crop-quality.ts:1601-1606`) has no sale-path caller, so the catalog's oilseed identity does not drive any sale admission check.

## How to fix

1. Add an `oil_manufacturer` channel to `markets.json` with `unit: 'lb'` and sourced ¢/lb premium; extend `direct_local`/`spot_elevator` only if an oil buyer cannot be a new row.
2. Add a `sunflower_flowers` catalog crop and product (with a `bunch` unit and a florist channel) so the two outlets are explicitly distinct.
3. Call `isOilseedWeightLot` on the sale path as the unit-admission guard. **Nearest owner:** `oilseedLbPerBushel`/`isOilseedWeightLot` at `crop-quality.ts:1589-1606`.

## Evidence

- `catalog/data/crops/sunflower.json:59-102`; `catalog/data/grain-handling.json:226-245`; `engine/crop-quality.ts:1589-1606`; `engine/specialty-contracts.ts:757-780`; `tools/registry/markets-specialty.ts:368`; `catalog/data/markets/markets.json:4-115`; `core/units.ts:13-19`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('catalog_list', { domain: 'markets' })` and grep for `oil` and `flower`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-verified absence. [[lat.md/catalog-domains#Products, markets, and finance]]
