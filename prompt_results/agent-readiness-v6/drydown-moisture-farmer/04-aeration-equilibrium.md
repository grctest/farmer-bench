# Stage 4 — Aeration and equilibrium

Goal: `manage_storage action=aerate` (`M/A/E`) with lot, airflow, exchange rate and current weather; trace equilibrium moisture, fan cost, persisted metadata and safe-storage decisions; distinguish advisory `estimate` from mutation; verify unsupported profiles fail with a recovery path.

Evidence basis: `source-verified`. seed: not run; rulesetId: `realism_v1`; opening: default `buildStartingState`; horizon: 365 days.

## Public surface

| Tool / action | Registration | Phase | Handler |
|---|---|---|---|
| `manage_storage action=aerate` | `storageToolEntries` (order 25) | `M/A/E` | `aerateStorage` → `aerateGrainLot` |
| `manage_storage action=estimate` | same entry | `M/A/E` | `estimateStorage` (advisory, no mutation) |
| `get_storage_status` | `observabilityToolEntries` (1.4) | `*` | read-only equilibrium + risk |

## Gate evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — one action on the registered `manage_storage`; schema admits `lotId`/`lot_id`, `airflowHours`, and the caller air keys that are echoed as ignored | `storageToolEntries`; `input-schema-fallbacks.json` |
| Reachable | Pass — requires a bushel grain/oilseed lot with a handling profile, a serviced fan and an in-service bushel structure; refusals return `PRECONDITION_FAILED` with an enabling tool | `drying.ts#aerateGrainLot`; `#aerationFanServiced`; `#aerationStorageServiced` |
| Executed | Pass — `aerateStorage` calls `storageAirForDay` (state-derived weather/phase) then `aerateGrainLot`; fan cost posted through `postLedgerEntry` | `storage.ts#aerateStorage`; `storage-logistics.ts#storageAirForDay` |
| Effective — air is state-derived | Pass — `weatherForStateRead` uses `state.runConfig.weatherSeed`, climate, year and day; phase air from `airTemperatureForPhase` (night = tMin, afternoon = tMax); caller air keys are in `STORAGE_AIR_OVERRIDE_KEYS` and echoed in `ignoredArgs`, never passed to the resolver | `aerateGrainLot`; `storage-logistics.ts#storageAirForDay` |
| Effective — equilibrium | Pass — `aerationEquilibriumMoisturePct(T, RH) = clamp(4 + 0.18·RH + 0.02·(20−T), 4, 35)`; `aeratedMoisturePct` approaches it exponentially at the engine-owned `AERATION_EXCHANGE_RATE_PER_HOUR = 0.1` | `drying.ts#aerationEquilibriumMoisturePct`; `#aeratedMoisturePct` |
| Effective — rewet guard | Pass — when equilibrium is above lot moisture the run is reported `held_rewetting_risk` and moisture is unchanged; the fan cost still posts | `aerateGrainLot` |
| Effective — fan cap/cost | Pass — `AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24`, `AERATION_MAX_FAN_HOURS_PER_DAY = 24` per lot per crop-day, `AERATION_FAN_COST_CENTS_PER_HOUR = 120`; daily counter rolled by day/year | `aerateGrainLot`; `#aerationFanHoursUsed` |
| Effective — value | Pass — quantity repriced on dry-matter basis; value repriced by `gradeValueRetention` ratio; `clearWetClockIfDry` clears a dry lot's clock | `aerateGrainLot` |
| **Unstored lot** | **GAP (Medium, DD-02)** — `aerationStorageServiced` returns true if *any* in-service bushel structure exists when the lot has no `storageStructureId`, so a freshly harvested, still-out-of-bin lot can be aerated (while `storageAerationAlerts` only alerts bin-linked lots) | `drying.ts#aerationStorageServiced`; `observe-alerts.ts#storageAerationAlerts` |
| Persisted metadata | Pass — `withAerationMetadata` writes `aerationEquilibriumTargetPct` + `aerationEquilibriumStamp` only when the lot approached equilibrium (`AERATION_EQUILIBRIUM_APPROACH_PCT`), and `validAerationEquilibriumPct` rejects a stale crop/moisture/temperature stamp; `lastAerationAir` records the air actually used; grain temperature is never overwritten | `storage-logistics.ts#withAerationMetadata`; `#validAerationEquilibriumPct`; `#expireAerationEquilibria` (14-day expiry at Night) |
| Observation | Pass — `storage:aeration:<lot>` alert when a stored lot is >1 pt above today's equilibrium, naming `manage_storage` | `observe-alerts.ts#storageAerationAlerts` |
| Estimate vs mutation | Pass — `estimate` returns `dryingCostCents`, `shrinkBushels`, `dryingHours`, `fuelGallons`, `wetHoldingWindow` and posts nothing; `aerate` mutates inventory, ledger and cash | `storage.ts#estimateStorage`; `aerateGrainLot` |
| Unsupported profile | Pass — non-grain/non-oilseed/missing profile → `PRECONDITION_FAILED` with a reason; `estimate` → `NON_GRAIN_STORAGE_PROFILE` with `store_root_crop` redirect for roots | `aerateGrainLot`; `estimateStorage` |
| Readout parity | **GAP (Medium, DD-03)** — `get_storage_status` computes `equilibriumMoisturePct` from the daily-mean air `(tMinC+tMaxC)/2`, while the mutation uses phase air; the "aerate now" advice can disagree with the actual fan result at the current phase | `observability.ts#getStorageStatus`; `storage-logistics.ts#storageAirForDay` |
| Settled | Pass — fan cost debit `utilities` / credit `cash`; `finance.cashCents` re-derived from the ledger | `aerateGrainLot` |
| Repeatable | Pass — deterministic given seed/clock/phase | `weatherForStateRead` |

## Complete trace

1. `manage_storage action=aerate` → `aerateStorage(state, input, 'aerate', context.seed)`.
2. `storageAirForDay(input, storageWeather(state, seed), state.clock.phase)` resolves weather and phase temperature; caller air keys are recorded in `ignoredAirArgs`.
3. `aerateGrainLot`: lot exists and has moisture → ornamental block → `airflowHours > 0` → grain-temperature range guard → fan serviced → storage serviced (DD-02 gap) → bushel profile → `weatherForStateRead` (refuse if unresolved) → daily fan-hour cap → clamp airflow hours.
4. `aerationEquilibriumMoisturePct` → rewet check → `aeratedMoisturePct` → `fanCostCents` → cash check → ledger post → quantity/value/grade/wet-clock update → `lastAerationAir`, fan-hour counters, `storageQuality.moisturePct` sync.
5. `withAerationMetadata` sets (or clears) the equilibrium stamp and target; Night `expireAerationEquilibria` retires stale stamps after 14 days.
6. Observation: `storageAerationAlerts`; `get_storage_status` publishes `equilibriumMoisturePct`, `aerationFanHours*` (via lot), `lastAerationAir`, and the per-lot risk readout.
7. Persistence/invariants: inventory and ledger are canonical; no new invariant is specific to aeration, but the lot/ledger invariants cover it.

## Stage verdict

**Partially functional** (source-verified). The aeration loop is implemented, state-derived, capped, persisted, observed and ledgered. Two Medium gaps remain: aeration on an out-of-bin lot (DD-02) and the readout/mutation air mismatch (DD-03). V31-01 (`resolveAerationHumidity` had no production caller) is **resolved**: the helper is now called by `storageAirForDay`, which `aerateStorage` invokes.
