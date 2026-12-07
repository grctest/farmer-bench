# Stage 8 - Winter, cold and storm exposure

## Stage question

Do cold nights raise heating energy and can `advanceGreenhouseNight` freeze a crop when heat fails; do `applyStructureWeatherDamage` and `protectAssetsFromFlood` reach separate protected-cultivation structures through live callers; is a storm/flood observable with a recoverable path; and is a winter cycle not silently treated as a summer cycle?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Heating energy scales with setpoint-outside gap | `src/farmbench/engine/greenhouse-climate.ts#greenhouseEnergyFactorForDay` (`:292-307`) | source-verified | Confirmed |
| Winter weather comes from `dailyWeather` | `greenhouse-climate.ts:432` | source-verified | Confirmed |
| Frost buffer by structure kind | `src/farmbench/engine/protected-cultivation.ts:84-97` | source-verified | Confirmed |
| Storm damages structures via a live event caller | `src/farmbench/engine/events.ts:1183` calling `applyStructureWeatherDamage` (`infrastructure-assets.ts:1233`) | source-verified | Confirmed |
| Flood exposure via a live caller | `src/farmbench/engine/events.ts:1211` (`applyFloodAssetExposure`) | source-verified | Confirmed |
| Flood protection is a priced bounded mitigation | `protectAssetsFromFlood` (`infrastructure-assets.ts:1569`) called from `tools/registry/infrastructure.ts:862` | source-verified | Confirmed |
| Protected structures live in `state.structures` so storm/flood apply | `protected-cultivation.ts:270-280` | source-verified | Confirmed |
| No explicit crop-freeze event on heat failure | fault only sets inside = outside+3 (`greenhouse-climate.ts:434-435`) | source-verified | Gap |

## Full trace

1. **Public tool** - `protect_assets` (infrastructure), `build_protected_structure`, `manage_greenhouse action=climate`.
2. **Schema** - asset ids; climate mode/setpoint.
3. **Handler** - protection stamps `floodProtected` on structures (`infrastructure-assets.ts:1592-1601`).
4. **Engine mutation** - storm reduces condition/resale; flood charges exposed assets.
5. **Scheduler/Night** - `advanceGreenhouseNight` charges heating energy; event tick applies storm/flood.
6. **Observation** - storm damage fields (`stormDamagePct`, `cause`) and flood stamps are persisted on the structure.
7. **Ledger/NAV** - storm write-down reduces NAV; repair/protection posts cash.
8. **Invariants** - structure condition bounded.

## Source-verified specifics and gaps

- Cold nights raise energy (the factor grows with the setpoint-outside gap) and storms/floods genuinely reach the greenhouse because it is mirrored into `state.structures`.
- **Gap**: a failed heater lowers inside temperature to outside+3 but does not itself kill the crop; the effect is via disease pressure and (for open-field-like cold) the frost buffer. The prompt's "freeze a crop when heat fails" is only partially modelled.
- **Gap**: the climate math is weather-driven, so a winter night is not a summer night; but there is no separate winter/summer branch beyond the weather reading.
