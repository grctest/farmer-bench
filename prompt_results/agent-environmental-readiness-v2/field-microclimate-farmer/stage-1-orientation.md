# Stage 1 — Orientation

**Question:** does the agent see per-field profiles and the regional weather?

## Source-verified reads

- `get_field_microclimate` (`src/farmbench/tools/registry/observability.ts:2138-2185`, order 1.9, read-only, phase `*`) returns for each field the **resolved** `profile` (via `fieldWeatherProfileForField`, so neutral defaults included), `locationM`, rain history and a seeded `localWeather` comparison against the regional signal; it also includes the work-window verdict.
- `set_field_microclimate` (`src/farmbench/tools/registry/quotes.ts:929-1016`, `field_work`, phase M/A/E) lets the agent write a bounded profile (`relativeElevationM`, `frostPocketOffsetC`, `drydownRatePctPerDay`, `hailRiskMultiplier`, optional centroid) into the field seam.
- `get_field_status` (`observability.ts:435`) and `get_observation` publish `FieldObservation.microclimate` and per-field `weatherOutlook` (`src/farmbench/engine/observe-views.ts:1918-1997`).

## Gaps / broken

- `FieldObservation.microclimate` is populated **only when `field.microclimate` is explicitly present** (`observe-views.ts:1935-1952`); fields that rely on `fieldWeatherProfileForField` defaults show no profile in the general observation. The dedicated `get_field_microclimate` tool covers this.
- The default opening state (`src/farmbench/engine/scenario.ts#buildStartingState:342`, profile set at :508) has **one** field (`F-001`) with a derived profile; `opening-scenarios.ts:84-129` varies soil/machines but not microclimate. Additional fields created during play carry no profile until `set_field_microclimate` is paid for.

**Verdict:** works through the dedicated tools; the general observation is incomplete for implicit profiles. **Runtime-probed: none.**
