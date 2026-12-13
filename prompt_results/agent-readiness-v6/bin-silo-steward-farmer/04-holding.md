# Stage 4 - Holding

**Verdict: Executed and Effective in source. Aeration is bounded, fan cost is engine-owned, and moisture/value conservation is explicit.**

`manage_storage action=aerate` calls `aerateGrainLot`: airflow hours are capped at the published maximum, the exchange rate is clamped to the engine rate, equilibrium moisture comes from air temperature and humidity, the lot moves toward equilibrium, fan cost posts to utilities/cash, and quantity is recomputed from dry-matter conservation when moisture falls. Wet-holding clocks advance from persisted hours, and silo-heating risk is a pure predicate published as alerts.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `aerate` | `storage.ts:1698-1742` → `aerateGrainLot` (`drying.ts:2140`) | source-verified |
| Reachable | lot with recorded moisture, non-ornamental | `VALIDATION_ERROR` (`drying.ts:2151-2158`) | source-verified |
| Reachable | air from weather, caller air args ignored | `storageAirForDay(input, storageWeather(state, seed))` (`storage.ts:1704`), `ignoredAirArgs` (`:1719-1724`) | source-verified |
| Reachable | cash for fan | `INSUFFICIENT_FUNDS` (`drying.ts:2200-2202`) | source-verified |
| Effective | airflow cap | `Math.min(AERATION_MAX_AIRFLOW_HOURS_PER_CALL, input.airflowHours)` (`:2175-2178`) | source-verified |
| Effective | exchange clamp | `Math.min(input.exchangeRatePerHour, AERATION_EXCHANGE_RATE_PER_HOUR)` (`:2181-2184`) |
| Effective | equilibrium moisture | `aerationEquilibriumMoisturePct` (`:2186-2189`) | source-verified |
| Effective | moisture approach | `aeratedMoisturePct` (`:2190-2198`) | source-verified |
| Effective | fan cost from constant | `AERATION_FAN_COST_CENTS_PER_HOUR` (`storage.ts:1714`, `drying.ts:2199`) | source-verified |
| Effective | quantity dry-matter conservation | `:2219-2224` |
| Effective | value repriced by grade retention | `:2225-2229` |
| Effective | wet clock cleared once dry | `clearWetClockIfDry` (`:2245`) |
| Effective | storage-quality moisture copy moves | `:2250-2261` |
| Observable | equilibrium/air source metadata | `withAerationMetadata` (`storage.ts:1727-1732`) |
| Settled | utilities/cash fan cost | `:2203-2211` |
| Repeatable | repeated calls move toward equilibrium | `aeratedMoisturePct` is asymptotic | source-verified (function shape) |
| Runtime | an aeration season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Caller cannot set fan cost through the tool | `fanCostCentsPerHour: AERATION_FAN_COST_CENTS_PER_HOUR` (`storage.ts:1714`) | source-verified |
| Caller cannot exceed the fan exchange rate | clamp (`drying.ts:2181-2184`) | source-verified |
| Drying conserves dry matter | quantity formula (`:2219-2224`) | source-verified |
| Heating risk needs warm, wet, long-held grain | `siloHeatingRisk` (`storage-logistics.ts:1065-1072`) | source-verified |
| Wet-holding clocks advance in elapsed hours | `advanceWetHoldingClocks` (`:809-...)` | source-verified |

## Gaps

- None established.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
