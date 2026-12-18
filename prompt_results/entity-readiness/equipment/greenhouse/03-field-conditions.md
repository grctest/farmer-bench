# Stage 3: Best and worst conditions

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | climate mode/setpoint/humidity controls via `manage_greenhouse` |
| Reachable | PASS | protected field + seam prerequisites |
| Executed | PASS | `advanceGreenhouseNight` has a live Night caller (`labor-system.ts#runNightDomainPasses` line 544) |
| Effective | PARTIAL | disease pressure does reduce settled crop quality, but the published factor differs from the settled factor |
| Observable and recoverable | PARTIAL | three different disease-factor values are published/settled; fault appears in alerts/status but not the field `greenhouse` block |
| Settled and durable | PASS | nightly humidity/fault/energy writes persist on the field seam |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

- **Best conditions.** Stable humidity near the 70% target, moderate setpoint, venting that exchanges outside RH (0.35 exchange vs 0.12 closed), low `greenhouseDiseaseFactor`, active beneficials (each reduces pressure by 0.15, capped at 0.5).
- **Worst conditions.** `humidityPct > MOLD_HUMIDITY_THRESHOLD (78)` raises pressure up to +1.0; a seeded controller fault (0.4%/night, 7 days) adds +6 humidity and forces `inside = outside + 3`; an unchecked sticky-card count (≥20) raises a beneficial-release alert.
- **Disease math (three authorities, source-verified):**
  - `greenhouseDiseaseFactor(climate)` — bare stored humidity vs 78% plus beneficial reduction (`greenhouse-climate.ts`).
  - `greenhouseDiseaseFactorForDay(seed, day, climate)` — blends stored humidity with live outside RH at 0.35 (vent) / 0.12 (otherwise).
  - `greenhouseSettlementDiseaseFactor(seed, day, climate)` — adds a heat-mode degree-hour/cold-night term capped by `DEGREE_HOUR_PRESSURE_SCALE = 600` (×0.25).
- **Live settlement caller.** `src/farmbench/engine/agronomy.ts#createAgronomySystem` line 1745 uses `greenhouseSettlementDiseaseFactor` inside `fieldPestQuality`, multiplied by `(1 + 0.5 * infectionPressure)` — so disease pressure is a real quality haircut, not cosmetic.
- **Live Night caller.** `advanceGreenhouseNight` drifts humidity toward the target, advances faults, charges mode-scaled energy and writes `degreeHours = paid ? max(0, inside − 10) : previous`. It is called from `runNightDomainPasses` on every farm (owner-only included).
- **Alerts.** `greenhouseAlerts` (`greenhouse-climate.ts`) emits humidity, fault, pest and overdue-scout alerts with `enablingTool`; `observe-views.ts` merges them into `buildObservation`.

## Entity-specific checks

- `greenhouseDiseaseFactor` genuinely reduces harvest quality via `agronomy.ts#createAgronomySystem`. **PASS (source).**
- `buildObservation` publishes setpoints, current climate, sticky count, beneficial count, disease factor and a next tool. **PARTIAL** — the disease factor shown is the bare helper and the block omits `fault`; see `GH2-DISEASE-TERM` and `GH-OBS-FAULT`.
- `advanceGreenhouseNight` applies overnight humidity/disease; a working heater on a cold night creates degree-hour pressure. **PASS (source).**

## Findings

- **GH2-DISEASE-TERM (Medium, OPEN — re-verified this audit):** three divergent disease-factor values. The field observation (`observe-views.ts` line 3708) uses bare `greenhouseDiseaseFactor`; `manage_greenhouse status` (`greenhouse.ts` line 238) uses `greenhouseDiseaseFactorForDay`; settlement (`agronomy.ts` line 1745) uses `greenhouseSettlementDiseaseFactor` with the degree-hour/cold-night term; transplant health (`transplants.ts` line 534) uses the middle helper. An agent cannot reconcile the displayed pressure with the settled pressure.
- **GH-OBS-FAULT (Low):** the `greenhouse` block in `PestObservationView.greenhouse` (`observe.ts` line 1355) has no `fault` field, and `greenhouseAlerts` carries no machine-readable `code`. Faults are still visible via `manage_greenhouse status` and the alert message.

Back to the [pack index](README.md).
