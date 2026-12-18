# Stage 4: Settings and calibration

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_greenhouse action=climate` admits `mode`, `setpointC`, `targetHumidityPct` |
| Reachable | PASS | requires seam; `NOT_FOUND` without it |
| Executed | PASS | `setGreenhouseClimate` writes persisted fields |
| Effective | PARTIAL | stored values drive Night advance and settlement, but published disease factor does not match settlement; a faulted controller still bills full mode energy |
| Observable and recoverable | PASS | status publishes all stored settings, disease factor and `nextTool` |
| Settled and durable | PASS | energy posted nightly behind `utilities`/`cash`; settings survive ticks |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

- **Authority.** `setGreenhouseClimate` (`greenhouse-climate.ts#setGreenhouseClimate`) is the only writer of `field.greenhouseClimate.mode`, `.setpointC`, `.targetHumidityPct`. Bounds: `setpointC ∈ [2,40]`, `targetHumidityPct ∈ [30,95]`, finite; violating any → `VALIDATION_ERROR`. Missing values default to `climateTargetHumidity` (70) and `18`.
- **Stored values, not labels, are consumed.** `advanceGreenhouseNight` reads `climate.mode`, `.setpointC`, `.targetHumidityPct` to compute `inside`, humidity drift and `degreeHours`; `greenhouseSettlementDiseaseFactor` and `greenhouseEnergyFactorForDay` read the same stored fields plus seeded daily weather. No caller-supplied "perfect climate" label exists.
- **Energy, not a free declaration.** `CLIMATE_ENERGY_CENTS = {vent:400, heat:2400, closed:800}` per night, multiplied by `greenhouseEnergyFactorForDay` (cold nights raise heating demand, warm nights vent demand). `chargeGreenhouseEnergyOrNotice` posts `utilities`/`cash` once per field-night, or emits `GREENHOUSE_ENERGY_UNPAID` with `enablingTool: manage_greenhouse action=status` when cash is short. Setting a mode itself costs 0; the energy settles at Night.
- **Observation of settings and cost.** `manage_greenhouse action=status` returns `mode`, `setpointC`, `humidityPct`, `targetHumidityPct`, `degreeHours`, `stickyCount`, `beneficialReleases`, `fault`, `diseaseFactor`, `nextTool` and covered acres. `buildObservation` duplicates most of these on the field view.
- **Scope note.** The seam has no separate irrigation or lighting setpoint: irrigation is the field water-rights/`irrigate_field` path (`water-operations.ts#waterSystemStatus` is the stock-water authority), and energy is the mode-based nightly charge above. This matches `lat.md#Greenhouse climate and IPM`, which publishes vent/heat/closed only.

## Entity-specific checks

- Out-of-range or missing setpoints fail safely (`VALIDATION_ERROR`; defaults). **PASS (source).**
- A caller cannot declare a perfect climate while paying nothing: mode is engine-charged at Night. **PARTIAL** — when cash is short, `paid:false` skips the charge but humidity still drifts toward target and `degreeHours` keeps its previous value (stale), so control is effectively free during a cash shortfall; a faulted mode also keeps billing (see `GH-FAULT-ENERGY`).
- Current settings and their cost are observable. **PASS (source).**

## Findings

- **GH-FAULT-ENERGY (Medium):** while a controller is faulted, `advanceGreenhouseNight` still charges `CLIMATE_ENERGY_CENTS[climate.mode]` (e.g. 2,400c/night heat × weather multiplier) even though `inside = outside + 3` delivers no heat. The agent may switch to `closed` to stop the leak, but nothing in the status/alerts names the wasted charge.
- **GH2-DISEASE-TERM (Medium):** the `diseaseFactor` shown in status and field observation is not the value settlement applies.

Back to the [pack index](README.md).
