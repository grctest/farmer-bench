# Stage 4 - Settings and calibration

## Stage question

Do setpoints (temperature, humidity, ventilation, irrigation, lighting/energy) persist to `field.greenhouseClimate` and drive `advanceGreenhouseNight` and `greenhouseDiseaseFactor` from stored values rather than caller labels; do out-of-range or missing setpoints fail safely; can the agent observe settings and cost; and can a caller declare a perfect climate while paying nothing for energy?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Setpoints written to persisted climate | `src/farmbench/engine/greenhouse-climate.ts:202-211` | source-verified | Confirmed |
| Night reads persisted mode/setpoint | `src/farmbench/engine/greenhouse-climate.ts:436-440`, `:459-461` | source-verified | Confirmed |
| Disease factor reads persisted humidity/releases | `src/farmbench/engine/greenhouse-climate.ts:215-227` | source-verified | Confirmed |
| Energy cost by mode | `src/farmbench/engine/greenhouse-climate.ts:21-25` (`CLIMATE_ENERGY_CENTS`) | source-verified | Confirmed |
| Weather-scaled heating/vent demand | `src/farmbench/engine/greenhouse-climate.ts#greenhouseEnergyFactorForDay` | source-verified | Confirmed |
| Energy debit posted to utilities/cash | `src/farmbench/engine/greenhouse-climate.ts:310-330` | source-verified | Confirmed |
| Energy silently skipped when cash insufficient | `src/farmbench/engine/greenhouse-climate.ts:317` (`if (state.finance.cashCents < energyCents) return state`) | source-verified | **GH-M1** |
| No irrigation/lighting setpoint | climate type only has mode/setpointC/targetHumidityPct | source-verified | Gap |

## Full trace

1. **Public tool** - `manage_greenhouse action=climate`.
2. **Schema** - `mode`, `setpointC` (default 18), `targetHumidityPct` (default 70).
3. **Handler** - `setGreenhouseClimate` at `greenhouse.ts:97`.
4. **Engine mutation** - patches the persisted climate (`greenhouse-climate.ts:202-211`).
5. **Scheduler/Night** - `advanceGreenhouseNight` charges `CLIMATE_ENERGY_CENTS[mode] * greenhouseEnergyFactorForDay(...)`.
6. **Observation** - status exposes mode/setpoint/humidity/target/disease/next tool.
7. **Ledger/NAV** - one `utilities`/`cash` pair per seam-night (`chargeGreenhouseEnergy`).
8. **Invariants** - setpoint 2-40, target humidity 30-95.

## Source-verified specifics and gaps

- Stored values, not caller labels, drive night and disease: the night loop reads `climate.mode`/`climate.setpointC`, and the disease helper reads `climate.humidityPct`.
- Out-of-range setpoints fail with `VALIDATION_ERROR` and do not mutate state.
- **GH-M1**: when cash is below the nightly charge, the energy line is skipped entirely but the climate still advances (humidity integration, degree-hours, disease). The agent can therefore run a heated greenhouse for free while broke. The same silent-skip applies to the paid scout (`scoutGreenhouse` reports `costCents: 0` when uncharged, `greenhouse-climate.ts:551-567`).
- **Gap**: no irrigation setpoint and no lighting/energy setpoint exist; "calibration" has no greenhouse-specific interval in `CALIBRATION_KINDS`.
