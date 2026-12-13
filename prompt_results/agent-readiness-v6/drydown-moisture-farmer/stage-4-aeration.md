# Stage 4 - Aeration and equilibrium

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tool | `manage_storage action=aerate` (`src/farmbench/tools/registry/storage.ts:2340`, `:1690-1740`) |
| Phase | `M/A/E` |
| Schema | generated fallback: `lotId`, `airflowHours`, `airTemperatureC`, `relativeHumidityPct`, `exchangeRatePerHour` (the last four of the air fields are echoed as ignored where engine-owned) |
| Handler | `aerateStorage` (`storage.ts:1691-1740`) |
| Engine | `aerateGrainLot` (`src/farmbench/engine/drying.ts:2140-2286`), `aerationEquilibriumMoisturePct` (`:2186`) |
| Air source | `storageAirForDay(input, storageWeather(state, seed))` (`src/farmbench/engine/storage-logistics.ts:286-322`) - weather-derived, caller overrides returned as `ignoredArgs` |
| Mutation | lot moisture/quantity/value/grade, wet clock cleared if dry (`drying.ts:2245`), fan-cost ledger (`utilities`/`cash`, `:2199-2211`) |
| Persisted metadata | `withAerationMetadata` (storage quality / aeration record) |
| Observation | previous/new/equilibrium moisture, RH, fan cost, spoilage avoided (`drying.ts:2272-2285`) |
| Night caller | market-system uses the same `aerationEquilibriumMoisturePct` family via `preSaleStorageRiskView` reads |

## Estimate vs mutation

- `action=estimate` (`estimateStorage`, `storage.ts:2094-...)` is read-only and
  returns `state` unchanged; `maxMoisturePct` may come from the caller and is
  labelled `caller_supplied` (`storage.ts:2124-2133`).
- `action=aerate` mutates only as above. Unsupported handling profiles fail in
  `aerateGrainLot` with `VALIDATION_ERROR` (`drying.ts:2152-2158`), not a silent
  no-op.

## Exchange-rate honesty

The exchange rate is engine-owned: `aerateStorage` passes
`AERATION_EXCHANGE_RATE_PER_HOUR` and echoes any caller value as ignored
(`storage.ts:1700-1730`); `aerateGrainLot` also clamps a caller rate to the
published maximum (`drying.ts:2179-2184`).

## Verified findings

- **D31-R2 (Low):** `resolveAerationHumidity`
  (`src/farmbench/engine/harvest-moisture.ts:323-360`) has no production
  caller; the live humidity decision is `storageAirForDay`
  (`storage-logistics.ts:295-315`). The helper's documented "caller wins"
  precedence does not describe the engine-owned aeration path, so keeping it
  invites a future caller to reintroduce a caller-controlled RH.
- **D31-R3 (Low, from stage 1):** `get_storage_status` computes the equilibrium
  from `dailyWeather(seed, day)` (`observability.ts:261-263`) instead of the
  climate/year-aware `weatherForRunDay` used by the aeration tool.
- **D31-R4 (Low):** `aerateGrainLot` only *clears* a wet clock
  (`clearWetClockIfDry`, `drying.ts:2245`); it never stamps one. On humid air
  the lot moisture can rise above the profile's safe ceiling
  (`aerationEquilibriumMoisturePct` drives `aeratedMoisturePct` upward,
  `drying.ts:2190-2198`) while `wetHoldingLimitHours` stays undefined, so the
  Night heating/spoilage path (`market-system.ts:664-680`) treats the lot as
  non-wet. Only the numeric moisture fields reveal the change.

## Stage verdict

**Partially functional.** Aeration is weather-sourced, engine-rate-limited and
honestly priced, but the readout's weather source drifts from the tool's, and a
re-wetting aeration is not treated as wet-grain risk.
