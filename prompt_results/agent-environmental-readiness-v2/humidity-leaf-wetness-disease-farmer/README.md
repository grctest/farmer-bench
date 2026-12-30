# Prompt: The humidity-leaf-wetness-disease-farmer

Audit of `prompts/environmental-prompts/17-humidity-leaf-wetness-disease-farmer.md` against the current tree on 2026-12-28.
Lens: daily humidity and rain → canopy leaf-wetness hours → disease infection pressure → scouting / fungicide timing → yield.
Fixed seed: `1` (no live model provider).

## Verdict

**READY (implemented and verified).** All ten findings (F1–F10) are implemented at the root cause and covered by targeted tests (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status)). The humidity → leaf-wetness → infection-pressure → realized-quality → yield chain is live, reachable through the public tool surface, clears stale dry-day telemetry, raises a next-day forecast alert from accumulated degree-days, exposes profile-based disease economics (including greenhouse pressure), and prices the humidity lens through the real disease-severity yield factor.

| Severity | Finding | Status |
|---|---|---|
| High | Persisted `CropStand.infectionPressure` / `leafWetnessHours` are now written every tick, so a dry day clears the previous wet value. | Implemented and verified |
| High | `pestForecastAlerts` now uses accumulated plus daily degree-days through `pestAdvisoryPressure` and can fire. | Implemented and verified |
| High | The `humidity-leaf-wetness-disease-farmer` lens is now a disease-severity transform seeded from real infection pressure and `diseaseSeverityYieldFactor`. | Implemented and verified |
| Medium | `scout_field` is weather-aware, merges persisted infection pressure, and publishes per-guild epidemiology plus `leafWetnessHours` / `infectionPressure`. | Implemented and verified |
| Medium | `CROP_SPRAY_WINDOWS` now covers corn, corn_early, soybean and winter wheat. | Implemented and verified |
| Medium | `get_disease_risk` uses `pestTreatmentDecision`, publishes action/economic thresholds and the greenhouse factor, and is documented in `lat.md`. | Implemented and verified |

## Stages (section 3 of the prompt)

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Humidity, rain, leaf wetness and infection pressure are readable; `get_field_status` omits RH. |
| 2 | Humidity signal | [02-humidity-signal.md](02-humidity-signal.md) | RH is seeded, variable (46.6–86.8%) and non-neutral (only 2/365 days at 65%). |
| 3 | Leaf wetness | [03-leaf-wetness.md](03-leaf-wetness.md) | Rain + humid-night dew produce 0–24 h (mean 8.17 h, 87 distinct values). |
| 4 | Infection pressure | [04-infection-pressure.md](04-infection-pressure.md) | GDD × wetness × canopy × inoculum; live, persisted, fed into settlement (`1 + 0.5p`). |
| 5 | Decision | [05-decision.md](05-decision.md) | `get_disease_risk` → `scout_field` → `spray_field`; scouting/forecast/window gaps. |
| 6 | Greenhouse parallel | [06-greenhouse-parallel.md](06-greenhouse-parallel.md) | Threshold 78% RH; diseaseFactor 1.0→2.0; reaches settlement; build→enable→climate→status works. |
| 7 | Profit | [07-profit.md](07-profit.md) | Infection pressure reduces yield/grade; the lens counterfactual is a fixed proxy. |

## Other files

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.
- [verification.md](verification.md) — symbol anchors, files, probe transcripts and limitations.

## Evidence classes

- `source-verified` — read/inspected in this checkout.
- `runtime-probed` — executed in this checkout with seed `1` (dispatcher tool calls and/or direct engine calls).
- `inferred` — reasoning from verified facts without direct execution.

## Method

- Read the required `lat.md` docs (`weather.md`, `precision-agronomy.md`, `crops.md`, `tool-domains.md`, `tool-catalog.md`) and `README.md`.
- Verified every symbol named in the prompt plus the post-remediation symbols (`pestAdvisoryPressure`, `pestForecastAlerts`, `pestObservationAlerts`).
- Ran fixed-seed dispatcher probes (seed `1`) for the read surface, `scout_field`, `spray_field`, `get_disease_risk`, `manage_greenhouse` and the observation alert path; ran pure-function swaps for the weather → wetness → pressure → quality chain.
- Advanced a real session to planting day (day 104) to confirm live day progression; a full 365-day dispatcher run was not completed (about 1 minute per calendar day in this environment — see [verification.md](verification.md)).
- `prior/` and `probes/` were left untouched (neither directory exists in this folder for this run).
