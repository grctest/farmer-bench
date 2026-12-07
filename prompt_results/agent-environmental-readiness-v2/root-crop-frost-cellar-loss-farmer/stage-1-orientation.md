# Stage 1 - Orientation

Does the storage readout expose lot temperature, clamp condition and the frost exposure threshold before a cold night?

## Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Storage status tool | `get_storage_status` exposes root lot rows | `src/farmbench/tools/registry/observability.ts:265-300` | source-verified |
| Lot temperature | `holdingTempC` (and RH, ventilation) | `src/farmbench/tools/registry/observability.ts:280-282` | source-verified |
| Storage loss to date | `storageLossPct` | `src/farmbench/tools/registry/observability.ts:279` | source-verified |
| Clamp/frost condition | `frostProtected` from `clampCondition === 'protected'`, `clampDays` | `src/farmbench/engine/observe.ts:445-450` | source-verified |
| Frost exposure threshold | **Not exposed** - no projected frost-loss field; only the post-hoc notice | `src/farmbench/engine/crop-quality.ts:471-477` (formula is threshold 0 C) | source-verified |
| Forecast basis | weather forecast is a separate tool | `lat.md/weather.md#Daily weather` | committed-artifact |

## Per-stage trace

- **Tool / schema:** `get_storage_status` (root lot rows) and `get_observation` (frostProtected / storageLossPct). `get_weather_forecast` carries the minimum temperature separately.
- **Registration / availability:** observe/storage domains, every phase.
- **Handler:** read-only projections of persisted `lot.storageQuality`.
- **Engine mutation:** none.
- **Scheduler / Night caller:** the same state is written by the Night pass (Stage 3).
- **Persisted state / invariants:** `holdingTempC` in [-30, 50], `holdingRhPct` in [0, 100], bounded `clampCondition` enum (`state/invariants-sensing-marketing-water.ts:187-202`).
- **Observation / alert:** post-hoc `ROOT_FROST_EXPOSURE` notice; `CLAMP_HOLD_EXCEEDED` after 30 clamp days.
- **Ledger / NAV:** none at this stage.

## Notes

Temperature, clamp condition and realized loss are all visible. What is missing is a *forward* read: the agent sees the sub-zero forecast and the protected flag but not a projected frost loss for the upcoming night, so it cannot compare "protect now" against "do nothing" from the storage readout alone. See RFC-02.
