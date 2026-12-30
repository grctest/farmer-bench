# 04 — Holding (`manage_storage action=aerate`, `get_storage_status`)

Persona step: keep grain cool and sound — advance the wet-holding clock, aerate
toward the day's equilibrium moisture within the fan budget, watch the heating
predicate, and confirm dry matter is conserved and value reflects the new
quality.

## Tool and schema

| Field | Value | Evidence |
|---|---|---|
| Tool | `manage_storage action=aerate` | source-verified |
| Args | `lotId`/`lot_id`, `airflowHours` (default 24), declared air/fan keys echoed as `ignoredArgs` | `STORAGE_AIR_OVERRIDE_KEYS`; `manage_storage` fallback schema |
| Domain/phase | `storage` / `M/A/E` (no Night aeration) | source-verified |
| Handler | `storage.ts#aerateStorage` → `drying.ts#aerateGrainLot` | source-verified |
| Engine constants | `AERATION_MAX_AIRFLOW_HOURS_PER_CALL = 24`, `AERATION_MAX_FAN_HOURS_PER_DAY = 24`, `AERATION_EXCHANGE_RATE_PER_HOUR = 0.1`, `AERATION_FAN_COST_CENTS_PER_HOUR = 120`, `WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001` | `engine/drying.ts` |
| Equilibrium | `aerationEquilibriumMoisturePct(T, RH) = clamp(4 + 0.18·RH + (20−T)·0.02, 4, 35)` | `drying.ts` |
| Clock advance | `market-system.ts` per phase: `advanceWetHoldingClocks(next.inventory, phaseWindowHours)` | source-verified |
| Persistence | `withAerationMetadata` (equilibrium target + stamp), `expireAerationEquilibria` (Night), `validAerationEquilibriumPct` (read) | `engine/storage-logistics.ts` |
| Observation | `get_storage_status` lot rows + `storage:aeration:<lot>` alert | source-verified |

## Trace

1. **Air resolution** — `aerateStorage` calls `storageAirForDay(input,
   storageWeather(state, seed), clock.phase)`. `storageAirForDay` ignores every
   caller air key (`airTemperatureC`, `relativeHumidityPct`, `temperatureC`,
   `tMinC`, `tMaxC`, …) and reads only seeded weather through
   `resolveAerationHumidity`. `aerateGrainLot` re-resolves air through
   `weatherForStateRead(state.runConfig?.weatherSeed ?? 'farmbench')` and
   requires `air.source === 'weather'` else `PRECONDITION_FAILED`.
2. **Preconditions (engine)** — lot exists with numeric moisture; not
   ornamental; positive airflow; valid persisted grain temperature; fan
   serviced (`state.dryer` not out-of-service/condition 0); an in-service
   bushel structure; a bushel grain/oilseed handling profile.
3. **Fan-hour cap** — per-lot persisted `aerationFanHoursOnDay` for the current
   crop day caps the run at 24 h; a second call the same day returns
   `PRECONDITION_FAILED` ("daily fan-hour cap reached for this lot") with
   `enablingTool: 'get_storage_status'`. The cap resets next crop day.
4. **Equilibrium & moisture** — if today's equilibrium is wetter than the lot,
   the run is *held* (`aerationMode: 'held_rewetting_risk'`): moisture is not
   raised, but the fan cost is still posted and disclosed. Otherwise
   `aeratedMoisturePct` moves moisture exponentially toward equilibrium.
5. **Cost** — `fanCostCents = round(airflowHours × 120)`; cash gate
   `INSUFFICIENT_FUNDS`; one balanced ledger entry `utilities` debit / `cash`
   credit. Caller cannot set the rate: `exchangeRatePerHour`,
   `fanCostCentsPerHour` are echoed in `ignoredArgs`. (H-42-1 resolved.)
6. **Conservation** — `quantity = round(qty × (100 − m_old)/(100 − m_new))`
   when drying; value recomputed from per-unit value times a
   `gradeValueRetention` ratio. `clearWetClockIfDry` removes the wet clock when
   moisture reaches the safe maximum; the storage-quality moisture copy moves
   with the physical lot.
7. **Metadata** — `withAerationMetadata` persists
   `aerationEquilibriumTargetPct` + `aerationEquilibriumStamp` only when the lot
   is within `AERATION_EQUILIBRIUM_APPROACH_PCT` (1.5 pts) of equilibrium;
   `expireAerationEquilibria` retires the stamp after 14 days or on drift
   (>0.5 pt moisture / >3 °C grain temperature).
8. **Night listeners** — `market-system.ts` advances wet clocks per phase,
   expires equilibria, and prices wet-bin shrink, open-air exposure, bin-mixing
   share and `siloHeatingRisk` (warm/moist/holding thresholds; oilseed gate is
   lower). A heating lot loses `siloHeatingLossBu(q, 1,
   SILO_HEATING_LOSS_RATE_PER_DAY=0.002, prepMultiplier)` and emits
   `SILO_HEATING` with `realizedLossCents` and `enablingTool: 'manage_storage'`.
   (M-42-2 resolved.)
9. **Observability** — `get_storage_status` publishes per-lot moisture,
   wet-holding hours/limit, mycotoxin index, heating flag, next-day spoilage,
   status; `storageAerationAlerts` raises the "the fan can dry this now" alert.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Caller air/fan override ignored | yes (all echoed) | source-verified |
| Airflow cap 24 h/call | yes | source-verified |
| Daily fan-hour cap persisted | yes (per lot per day) | source-verified |
| Equilibrium from weather, not caller | yes | source-verified |
| Fan cost engine-owned (120c/h) | yes | source-verified |
| Cash gate + ledger post | yes, balanced | source-verified |
| Dry-matter conservation | yes (`(100−m)` ratio) | source-verified |
| Wet-holding advancement | yes, every phase (`advanceWetHoldingClocks`) | source-verified |
| Dry lot clears wet clock | yes (`clearWetClockIfDry`) | source-verified |
| Repeated-call behavior | capped; second call same day refused | source-verified |
| Heating predicate + shrink | yes (`siloHeatingRisk` + `siloHeatingLossBu`) | source-verified |
| Aeration equilibrium stamp + expiry | yes (14-day / drift) | source-verified |
| Failed-asset multiplier | applied through `prepMultiplier × failedStorageSpoilageFactor` | source-verified |
| Observation surfaces next step | yes (`storage:aeration:<lot>`, status words) | source-verified |

## Notes / minor drift

- `get_bin_safety_status` uses a different (raw) air resolver and air
  temperature fallback (F-06 in [01-orientation.md](01-orientation.md)).
- `aerateStorage`'s refusal `enablingTool` mapping keys off substrings in the
  reason: "fan" → `repair_machine`, "fan-hour cap" → `get_storage_status`,
  else `manage_storage`. It is slightly brittle but resolves to a plausible
  next tool.

## Gate verdict for this stage

| Gate | Verdict |
|---|---|
| Exposed | pass |
| Reachable | pass (requires cash + serviced fan + bushel bin) |
| Executed | pass |
| Effective | pass (equilibrium, fan-hour cap, conservation, heating priced) |
| Observable/recoverable | pass |
| Settled/durable | pass (stamp + expiry survive tick) |
| Repeatable | pass (cap resets daily) |

**Stage verdict: functional** (source-verified).
