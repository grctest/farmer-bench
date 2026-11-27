# Stage 7 — Tool and catalog wiring

The florist grade table must be loaded into the catalog and exposed through the sale tools, with caller price aliases reported as ignored. Tool registration is live; catalog grade rows are absent.

## What works

- Sale tools are registered: `sell_spot` via `sellSpotToolEntries` (`tools/registry/markets-tool-sell-spot.ts`), `sell_direct` via `marketChannelsToolEntries` (`market-channels.ts:92`, spread at `tools/registry.ts:164`), `sell_finished_good` (`markets.ts:660`). Optional `specialtyMarketToolEntries` and finished-good entries are also spread (`registry.ts:163`).
- `get_market_channels` (`quotes.ts:261-309`) exposes catalog channel rows with premium, capacity, labour, certification and enabling tool; `get_market_offers` (`observe.ts:1550`) exposes specialty document rows.
- `input-schema-fallbacks.ts:251-259` publishes `REJECTED_PRICE_ARG_KEYS` so caller aliases remain expressible but visibly non-authoritative.
- Catalog loading is documented as the authoritative source of prices (`lat.md/catalog-domains.md:19-23`), and `catalog/markets.ts#loadMarketCatalog` is read by the tools (`market-channels.ts:340-342`).

## What is broken or missing for an AI agent

- No florist grade table exists in `catalog/data/realism/grading.json` or any catalog file; the keyword sweep finds no `florist` id anywhere.
- No `sunflower_flowers` crop id in `catalog/data/markets/markets.json:4-115`, so no channel row loads for the persona.
- No `bunch` unit in `core/units.ts:13-19`, so the schema cannot express a bunch quantity.
- `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) lacks `grade`, so the sale tool cannot report a forged regrade as ignored (F-03).

## How to fix

1. Add the four florist haircuts to `catalog/data/realism/grading.json` and mirror them into `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) with provenance rows.
2. Add a florist channel row with `sunflower_flowers` and a bunch unit (`markets.json`, `core/units.ts:13-19`).
3. Add `grade` to the ignored alias sets (`markets.ts:105-117`, `tools/registry/markets.ts:95-100`) and echo it on every sale result.

## Evidence

- `src/farmbench/tools/registry.ts:163-164`; `tools/registry/market-channels.ts:92,340-342`; `tools/registry/quotes.ts:261-309`; `engine/markets.ts:105-117`; `tools/input-schema-fallbacks.ts:251-259`; `catalog/data/markets/markets.json:4-115`; `core/units.ts:13-19`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('catalog_list', { domain: 'grading' })` and grep for `florist`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-verified absence. [[lat.md/catalog-domains#Products, markets, and finance]]
