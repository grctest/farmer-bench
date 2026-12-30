# Hail-swath farmer — agentic readiness audit

Audit of `prompts/environmental-prompts/14-hail-swath-farmer.md` against the current tree on 2026-12-28. Lens: wind-driven hail swaths (swath geometry + per-field multipliers deciding which fields are struck and how hard) over a full 365-day season.

## Verdict

**Ready** — every finding (F-01..F-12) from the 2026-12-28 audit is implemented and verified in the current tree. The swath is now the sole hail authority, per-field and per-zone intensity differ on the band, non-lethal hail carries a persisted yield factor into harvest settlement, seed `1` sees a year-0 hail storm, the `hail-swath-farmer` counterfactual is a real 365-day swath lens with a positive NAV delta, and the agent-facing tools publish location, wind direction and a pre-event hail outlook.

- Orientation: **pass** — `get_field_status` publishes `locationM` and a `hailOutlook` (probability, swath band centre/width, projected field intensity); `get_field_microclimate` publishes `windDirectionDeg`, `hailOutlook`, `hailDamagePct`; `get_observation`/`get_weather_forecast` retain wind direction (`runtime-probed`).
- Swath geometry: **pass** — `hailSwathIntensity` is directional and field-position dependent; `hailSwathGeometry` backs the band and the outlook (`runtime-probed`).
- Per-field intensity: **pass** — out-of-swath fields receive `0` (`HAIL_BACKGROUND_INTENSITY_SHARE = 0`), in-band fields get a swath-, exposure- and risk-scaled intensity; zoned strips resolve their own centroid swath (`runtime-probed`).
- Damage: **pass** — `hailDamageFactor` lowers quality and sets a persisted `hailYieldFactor` per hail day; young in-band stands still die above `HAIL_KILL_THRESHOLD`; the grid path uses the same stage-weighted factor (`runtime-probed` + source-verified).
- Response: **pass** — a surviving hail-damaged stand at/above the 0.35 replant threshold can be terminated and replanted; the `crop:hail` alert points to `get_field_status`; arming and the `get_replant_advice` flag remain live (`runtime-probed`).
- Settlement: **pass** — the persisted `hailYieldFactor` and `hailDamagePct` flow through standing-crop valuation and harvest settlement (grain and zone paths), so a non-lethal hail day moves bushels and NAV (`runtime-probed`).
- Profit: **pass** — seed `1` has a year-0 hail storm (day 134); `runLensCounterfactual('hail-swath-farmer','1',5)` returns a positive NAV delta and `pass: true`; the full 365-day lens prices the on-band vs off-band stand (`runtime-probed`).

## Evidence classes

- `source-verified` — read in the current tree (`src/`, `lat.md/`).
- `runtime-probed` — executed with Bun 1.5.0 on 2026-12-28 via `createRun({ seed: '1' })`, `createSession` / `invokeTool`, `hailSwathIntensity`, `createAgronomySystem` + `runTick`, and `runLensCounterfactual`.

## Report contents

- [verification.md](verification.md) — evidence ledger and probe results
- [01-orientation.md](01-orientation.md) — stage 1: wind direction, location and hail threat
- [02-swath-geometry.md](02-swath-geometry.md) — stage 2: directional swath path
- [03-per-field-intensity.md](03-per-field-intensity.md) — stage 3: per-field intensity and exposure
- [04-damage.md](04-damage.md) — stage 4: swath intensity to stand damage
- [05-response.md](05-response.md) — stage 5: scout, replant, insurance
- [06-settlement.md](06-settlement.md) — stage 6: harvested bushels, revenue, claims
- [07-profit.md](07-profit.md) — stage 7: fixed-seed 365-day consequence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Headline findings

| Id | Severity | Finding |
|---|---|---|
| F-01 | High | Out-of-swath fields still take the 0.3 `HAIL_BACKGROUND_INTENSITY_SHARE` haircut (`runtime-probed`: 17.85% damage on the unhit field) |
| F-02 | High | One hail day is averaged away by `seasonQualityIndex`; non-lethal hail costs ~0.01–0.02% of season yield |
| F-03 | High | Seed 1 has zero hail events in year 0; matching lens returns `delta 0`, `pass: false` |
| F-04 | Medium | No pre-event hail threat / swath outlook in any tool |
| F-05 | Medium | `set_field_microclimate` relocates a field and zeroes `hailRiskMultiplier` for free |
| F-06 | Medium | A hail-damaged but non-failed stand cannot be terminated or replanted |
| F-07 | Medium | Hail damage alert points at `get_field_microclimate`, which cannot show the swath |
| F-08 | Medium | Zoned stands share one field-level `hailIntensity`; zones cannot differ |
| F-09 | Low | Seeded hail is always `medium`; the 0.6 kill gate is only reachable at the band centre |
| F-10 | Low | `get_field_microclimate.localWeather` omits `windDirectionDeg` |
| F-11 | Low | Grid tick and scalar agronomy use two different hail damage formulas |
| F-12 | Low | `cropWeatherStress` computes `hailReplantRecommended` but the agronomy tick discards it |

## Method

Every cited `src/...ts#symbol` and `lat.md` reference was checked in the current tree. Runtime probes used fixed seed `1` (plus one synthetic seed for the swath straddle probe) through the public dispatcher and `runTick`; no live model provider was invoked. No files under `src/`, tests, catalogs, config, `lat.md/`, `prior/` or `probes/` were modified.
