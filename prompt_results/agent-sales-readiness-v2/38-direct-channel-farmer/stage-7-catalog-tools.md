# Stage 7 - Catalog and tools

Does `markets.json` load channel definitions that `marketChannelsToolEntries` exposes?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Catalog data | `src/farmbench/catalog/data/markets/markets.json` (direct_local, direct_csa, florist_direct, flower_cull, oil_crush, food_hub) | source-verified |
| Catalog loader | `loadMarketCatalog` (`src/farmbench/catalog/markets.ts`) per `lat.md/catalog-domains.md` | source-verified |
| Sale handler | `marketChannelsToolEntries` -> `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:409-1269`) | source-verified |
| Registry wiring | `src/farmbench/tools/registry.ts:79`, `:168` | source-verified |
| Channel source in handler | `context?.catalog?.markets.channels` (`market-channels.ts:462-464`) | source-verified |
| Unknown channel code | `UNKNOWN_CHANNEL` (`:465-471`) | source-verified |
| Channel type gate | direct/contract only (`:472-484`) | source-verified |

## Trace

The handler resolves the channel by id from the loaded catalog, rejects unknown ids and non-direct/contract channel types, checks crop scope including wildcard and livestock/finished-good exceptions, then proceeds to grade, unit, lien, moisture, capacity, certification and pricing gates. The read tool reads the same catalog array.

## Result

Functional. Channel definitions are real catalog data and the sale tool consumes them; no copied channel table was found.
