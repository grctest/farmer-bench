# Stage 5 — Wind-chill danger

**Question:** do `coldStressIndex` / `stressIsDangerous` surface dangerous thresholds before losses?

## Source-verified mechanics

- `coldStressIndex(tempC, windMps)` (`src/farmbench/engine/livestock-depth.ts:289-296`) uses the NWS wind-chill formula with wind converted to km/h; below `CALM_WIND_MPS` the index is the rounded air temperature.
- `stressIsDangerous(index, 'cold')` returns `index <= COLD_DANGER_WINDCHILL_C` (`livestock-depth.ts:299-305`; documented threshold −12 °C at `lat.md/nutrient-herd-detail#Body condition and hazards`).
- The tick computes `windChillC = coldStressIndex(tMinC, runWx.windMs)` and adds a wind-dependent penalty and mortality, reduced by shelter kind (barn 0.1, shelter 0.35, windbreak 0.6, open 1) (`src/farmbench/engine/livestock-tick.ts:205-221`).
- Alerts/observations: `COLD_STRESS_DANGER` Night notice (`:268-280`), `get_herd_status.thermal.coldDanger/coldThreshold` (`foundation.ts:399-415`), and `get_observation.herds[].coldDanger/windChillC` (`observe-views.ts:2109-2124`).

## Gaps / broken

- `get_herd_status` computes the index from raw `dailyWeather`, so a wind-chill warning under a cool regime can disagree with the tick's regime-aware value.
- The danger threshold is a single constant; there is no duration/acclimatisation band, so a one-night −13 °C wind chill and a week-long one look identical in the readout.

**Verdict:** works — real threshold, real penalty, real notice; regime read divergence persists. **Runtime-probed: none.**
