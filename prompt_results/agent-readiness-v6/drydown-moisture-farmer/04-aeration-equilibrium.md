# Stage 4 — Aeration and equilibrium (`manage_storage action=aerate`)

Verdict: **Partially functional** — aeration mutates moisture/value and persists equilibrium metadata, but humidity resolution is duplicated by a dead canonical helper (F-07), the readout uses a different weather resolver than the fan (F-06), and humid aeration can re-wet a lot without stamping a wet clock (F-08).

Audit context: seed not re-probed · `realism_v1` · canonical default opening · 365-day horizon · evidence class **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `storage.ts#storageToolEntries` `manage_storage` action `aerate` (order 25, storage, `'M/A/E'`); closed generated schema admits `lotId`, `airflowHours`; `airTemperatureC`/`relativeHumidityPct`/`exchangeRatePerHour` echoed as ignored (`storage.ts:1726–1731,1745`). | source-verified |
| Reachable | Pass | Requires a lot with numeric `moisturePct`, non-ornamental bushel unit, positive airflow ≤24 h, cash for the fan bill (`aerateGrainLot` validation `storage.ts:2149–2200`). | source-verified |
| Executed | Pass | `aerateStorage` → `storageAirForDay(input, storageWeather(state, seed))` → `drying.ts#aerateGrainLot` → `withAerationMetadata`. | source-verified |
| Effective | Pass | `aerationEquilibriumMoisturePct` + `aeratedMoisturePct` exponential approach at engine-owned `AERATION_EXCHANGE_RATE_PER_HOUR=0.1`; updates quantity, moisture, grade, value, storage-quality moisture copy, clears wet clock when dry; posts `utilities`/`cash` fan cost. | source-verified |
| Observable/recoverable | **Fail** | `get_storage_status` equilibrium uses `dailyWeather(seed, day)` while the fan uses `weatherForRunDay({seed, climate, yearIndex, day})` (F-06); `resolveAerationHumidity` has no production caller (F-07); a lot re-wetted above the safe ceiling gets no wet clock (F-08). | source-verified |
| Settled/durable | Pass | `withAerationMetadata` persists `lastAeratedDay`, `lastAeratedYearIndex`, `aerationEquilibriumTargetPct`, `grainTemperatureC`, `grainHumidityPct`; `dryGrainLot` drops the stale equilibrium after a moisture-removing batch; `assertStateInvariants` validates lot clocks and units. | source-verified |
| Repeatable/economical | Pass (mechanical) | Re-aeration approaches the same equilibrium; `INSUFFICIENT_FUNDS` and `VALIDATION_ERROR` guard paths refuse safely. Persona economics not established. | source-verified |

## Complete trace

- **Public tool/action + schema.** `manage_storage{action:'aerate', lotId, airflowHours?}`; caller air/humidity/exchange keys admitted but echoed in `ignoredArgs`; no `dry_run` on observe reads.
- **Registration/availability.** `storageToolEntries` order 25; dispatch `storage.ts:2388–2390` (`aerateStorage`); phase `'M/A/E'`; no domain prerequisite.
- **Handler.** `aerateStorage` (`storage.ts:1705–1749`) resolves air from `storageAirForDay` over `storageWeather` (`weatherForRunDay` with climate/year), calls `aerateGrainLot` with `fanCostCentsPerHour = 120`, `airflowHours` default 24, engine exchange rate, then wraps result state in `withAerationMetadata`.
- **Engine mutation.** `drying.ts#aerateGrainLot` validates lot/air, clamps airflow to `AERATION_MAX_AIRFLOW_HOURS_PER_CALL=24` and exchange rate to `AERATION_EXCHANGE_RATE_PER_HOUR`, computes equilibrium and rounded moisture, `fanCostCents = round(airflowHours × rate)`, checks `state.finance.cashCents`, posts `utilities`/`cash`, re-grades via `grainGradeAfterDrying`, recomputes quantity/value with `gradeValueRetention`, applies `clearWetClockIfDry`, updates `storageQuality.moisturePct`. `storage-logistics.ts#withAerationMetadata` persists the equilibrium/air record.
- **Scheduler/Night caller.** `aerate` is synchronous (no scheduler order). Night reads the persisted equilibrium through `mycotoxinRiskContextForLot` (`drying.ts:1272–1292`) so an aerated lot is priced on the air it actually saw; Night shrink uses the lot's wet clock/staged state.
- **Persisted state/invariants.** `aerationEquilibriumTargetPct` is consumed by `mycotoxinRiskIndex` (lowers realized moisture) and cleared by `dryGrainLot`; `assertStorageAssignments` forbids a dry lot keeping a wet clock; lot units validated.
- **Observation/alert.** `get_storage_status` publishes `equilibriumMoisturePct`, `relativeHumidityPct`, `airTemperatureC`, `fanCostCents` is in the aerate result; `storageAirForDay` returns `source: 'weather'|'default'` and `ignoredArgs`.
- **Ledger/NAV settlement.** One `utilities`/`cash` posting per call; cash refreshed from `accountBalanceCents`; NAV inventory bucket uses updated `lot.valueCents`.
- **Exact source symbols.** `drying.ts#aerateGrainLot`, `#aerationEquilibriumMoisturePct`, `#aeratedMoisturePct`, `#AERATION_MAX_AIRFLOW_HOURS_PER_CALL`, `#AERATION_EXCHANGE_RATE_PER_HOUR`, `#WET_BIN_SPOILAGE_RATE_PER_HOUR`, `#clearWetClockIfDry`; `harvest-moisture.ts#resolveAerationHumidity` (no production caller); `storage-logistics.ts#storageAirForDay`, `#withAerationMetadata`, `#STORAGE_AIR_OVERRIDE_KEYS`; `weather.ts#weatherForRunDay`, `#dailyWeather`.

## Unsupported profiles / recovery

- A lot without numeric moisture or with an ornamental unit returns `VALIDATION_ERROR`/`NON_BUSHEL_LOT` with no state change; insufficient cash returns `INSUFFICIENT_FUNDS`. The advertised "unsupported profiles fail with a recovery path" holds at the tool layer.
- `estimate` is advisory only (`estimateStorage` posts nothing) and is the recovery readout for "can I aerate safely"; its caller-controlled `maxMoisturePct` caveat is F-09.
- No runtime probe was run; the F-06/F-07/F-08 statuses are source-derived.
