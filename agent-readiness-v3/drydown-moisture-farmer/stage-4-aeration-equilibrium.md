# Stage 4 — Aeration and equilibrium

## Intended behavior

An agent should be able to aerate a bin toward humidity-driven equilibrium moisture, know the safe-storage threshold, and spend fan energy to bring a wet lot down without heat damage. `lat.md/crop-operations#Crop operations#Hauling and storage` says `aerationEquilibriumMoisturePct` and `mycotoxinRiskIndex` "price aeration and warm wet storage"; `lat.md/weather#Weather and climate#Field weather` supplies humidity inputs; `lat.md/crop-operations#Crop operations#Hauling and storage` also names `BIN_PREP_MULTIPLIER_PREPPED/BATTED` as spoilage scalers.

## What works now

- The pure math exists and is correct in isolation: `aerationEquilibriumMoisturePct(airTemperatureC, relativeHumidityPct)` returns a bounded 4-35% EMC (`src/farmbench/engine/drying.ts:367-383`); `aeratedMoisturePct` approaches equilibrium exponentially with airflow hours and an exchange rate (`drying.ts:385-405`); `resolveAerationHumidity` picks caller RH, then weather RH, then neutral RH with a source label (`src/farmbench/engine/harvest-moisture.ts:176-210`). `heatDamageShare` and `storageValueCents` price high-temperature drying and stored value (`drying.ts:447-571`).
- `manage_storage {action:'prep_bin'}` is a real paid mutation: it checks bin capacity and empty fraction, posts a 2,500c ledger cost, consumes 2 owner hours, and stamps `lastBinPrepYearIndex`/`lastBinPrepDay`/`binBaited` on the structure (`src/farmbench/tools/registry/storage.ts:241-382`).
- `safeStorageMoisture` is used on the read path: `manage_storage estimate` returns `moistureSafe`, `fitsStorage`, and `safe` against the profile min (`storage.ts:803-812,933-934`).
- Weather RH is generated and exposed through `get_weather_forecast` (`weather.ts:157`, probe), so the input needed for humidity-resolved aeration is available.

## What is broken or missing now

1. **There is no aeration action or tool.** `manage_storage` accepts only `estimate|prep_bin|enter_bin|dry|dry_batch|move` (`storage.ts:779-786`; probe: `action:'aerate'` → `VALIDATION_ERROR` with that allowed list). `get_storage_status`, `aerate_grain`, `get_moisture_status`, and `get_dryer_status` are all `UNKNOWN_TOOL` (probe of the 401-tool registry). The only way to change lot moisture is `dry_batch`; humidity has no effect on a stored lot.
2. **EMC helpers are dead.** Source-wide grep finds `aerationEquilibriumMoisturePct`, `aeratedMoisturePct`, and `resolveAerationHumidity` only in their definitions and the public barrels (`src/farmbench/public/engine.ts:280-281`, `engine-markets.ts:9-10`). They never reach a tool, a tick, or settlement.
3. **Bin prep is inert on the default seed-1 ruleset.** `binPrepSpoilageMultiplier` is applied only when `runConfig.rulesetId === 'realism_v1'`; standard runs hard-code `prepMultiplier = 1` (`src/farmbench/engine/market-system.ts:196-219`). The persona pays 2,500c for `prep_bin` on a standard run and receives no reduced spoilage.
4. **No stored-grain temperature or bin RH state exists.** Mycotoxin pricing uses a fixed 20 C ambient (`src/farmbench/tools/registry/markets.ts:427-434`) and Night silo-heating uses a provisional 25 C (`market-system.ts:198-201`), so there is nothing to aerate *toward* beyond the helper's inputs.
5. **No airflow/fan-energy budget.** There is no fan asset, airflow-hours input, or energy posting for aeration; only `heatDamageShare` and `estimateDrying` exist as advisory math.

## Exact fixes

- Add `aerate` to `allowedActions` in `manage_storage` (`storage.ts:779-786`) and implement it: resolve RH with `resolveAerationHumidity({callerRelativeHumidityPct, weatherRelativeHumidityPct: weatherForRunDay(...).relativeHumidityPct})`, compute EMC with `aerationEquilibriumMoisturePct`, update `lot.moisturePct` with `aeratedMoisturePct`, regrade via `grainGradeAfterDrying`, and post a bounded fan-energy ledger cost. Return `equilibriumMoisturePct`, `source`, `airflowHours`, and `newMoisturePct`.
- Add a `get_storage_status` read tool returning each bu lot's `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, structure prep state, and `safeStorageMoisture` verdict so the agent can decide whether to aerate or dry.
- Either apply `binPrepSpoilageMultiplier` on standard runs (`market-system.ts:218`) with a published rate, or have `prep_bin` return an explicit `ruleset: 'standard'` note that the benefit is realism-only, so the agent does not pay for a cosmetic action.
- Add a bounded bin-air state seam (grain temperature and RH) so `aerationEquilibriumMoisturePct` and `mycotoxinRiskIndex` can use observed values instead of 20/25 C constants; keep the provisional constants as documented fallbacks.
