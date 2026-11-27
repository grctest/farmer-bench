# Stage 1 — Orientation

**Question:** does the agent see daily tMax, thermal bands, herd status, ration scores and shelter inventory before losses land?

## Source-verified reads

- `get_observation` publishes `weather.tMaxC`, `relativeHumidityPct`, `heatDome` (armed/streak/trigger) from `weatherForRunDay` (regime-aware), and per-herd `thi`, `windChillC`, `heatDanger`, `coldDanger`, `thermalThreshold` when a seed is present (`src/farmbench/engine/observe-views.ts:1450-1502,2102-2125`).
- `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:112`, handler block :219-417) publishes a `thermal` object with `thi`, `heatDanger`, `heatThreshold`, `coldDanger`, `coldThreshold` and `shelterKind`, plus `water` and `newborn` blocks.
- Heat-pressure notices (`heat stress at N C: intake down to Xx`) are published through `herdDiscipline.notices` into Night notices (`livestock-husbandry.ts:244-248`, `livestock-tick.ts:748-761`).
- Mitigation levers are reachable: `manage_livestock action=shelter` (`shelterKind: open|windbreak|shelter|barn`, `registry-livestock-followups.ts:904-960`) and `action=microclimate` with `airflowHours` (`registry-livestock-husbandry.ts:1312-1347`).

## Gaps / broken

- **Read/tick divergence:** `get_herd_status` computes weather with raw `dailyWeather(context?.seed ?? state.configId, day)` (`foundation.ts:219-225`), while the nightly tick uses regime-aware `weatherForRunDay({ climate: state.climate, ... })` (`src/farmbench/engine/livestock.ts:379-386`). In a heat regime the two surfaces disagree by up to +4 °C, so a "safe" status can coincide with a heat-stressed tick.
- No single observation field reports the current `heatIntakeFactor`; the agent sees only prose notices and the raw tMax/THI.

**Verdict:** works but read surfaces disagree under regimes. **Runtime-probed: none.**
