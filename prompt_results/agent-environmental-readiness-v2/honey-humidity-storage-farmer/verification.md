# Verification - honey humidity storage

Source-only verification of the symbols the prompt names. No app, dispatcher
probe or model provider was run.

| Prompt symbol | Status | Evidence |
| --- | --- | --- |
| `apiary-quality.ts#honeyGrade` | Live | 128-180; grades moisture, purity, crystallization, residue and smoke into A/B/C/processing with multipliers 164-169 |
| `apiary-quality.ts#dryStorageSuitability` | Live | 246-301; temp > 30, humidity > 65, moisture > 18.6 penalties; `sqrt(days)` scaling; crystallization at < 10 C for > 90 days |
| `registry-livestock-bees-actions.ts#manageBeesStorage` | Routed but re-exported | Actual handler is `registry-livestock-bees-storage.ts#manageBeesStorage` (17-133), re-exported at `registry-livestock-bees-actions.ts` 1545 and dispatched at `registry-livestock-bees.ts` 260-261 |
| `weather.ts#relativeHumidityForDay` | Connected in the tick | 472-503; `weatherForRunDay` carries it; `bees.ts` 1082-1087 -> `bees-winter-storage.ts` 107-115 -> `advanceHoneyStorage` |
| `apiary-quality.ts#harvestCapacity` | Live gate | 913-945; used by `registry-apiary-harvest.ts` 143-193 |
| `observe.ts#buildObservation` storage/residue/humidity surface | Partial | `foundation.ts` 840-870 publishes storage fields and holds; apiary alerts `bees.ts` 854-978; no dedicated storage-climate alert |
| `input-schema-fallbacks.*` | Present | `manage_bees` accepts `tempC`, `humidityPct`, `days`, `moisturePct`, `floralPurityPct`; harvest echoes the non-authoritative ones as `ignoredArgs` (`registry-apiary-harvest.ts` 241-251) while storage consumes them |

## Explicit gap check

`relativeHumidityForDay` **does** reach `dryStorageSuitability`/`honeyGrade`
through the nightly apiary settlement (`bees-winter-storage.ts` 107-130). It
is **bypassed** by the `storage` tool, which accepts caller climate and
regrades lots (F35-01). The prompt's "caller-supplied defaults" suspicion is
therefore half right: weather is wired, but the tool overrides it.
