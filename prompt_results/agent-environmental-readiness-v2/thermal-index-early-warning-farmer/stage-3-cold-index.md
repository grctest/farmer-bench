# Stage 3 — Cold index

**Question:** how is the wind-chill danger band computed, and is it live in the tick?

**Source-verified (`src/farmbench/engine/livestock-depth.ts`):**
- `:289-296` — `coldStressIndex(tempC, windMps)` converts wind to km/h, returns air temperature below `CALM_WIND_MPS`, else NWS wind-chill `13.12 + 0.6215T - 11.37·v^0.16 + 0.3965·T·v^0.16`, rounded.
- `:299-305` — `stressIsDangerous(index, 'cold')` returns `index <= COLD_DANGER_WINDCHILL_C` (-12 °C per `lat.md/nutrient-herd-detail.md:53`).
- **Live tick caller:** `src/farmbench/engine/livestock-tick.ts:205-220` computes `windChillC = coldStressIndex(tMinC, runWx.windMs ?? 0)` and `coldDanger = stressIsDangerous(windChillC, 'cold')`; when dangerous and wind-chill is below air temperature, it adds `addedPenalty = (tMinC - windChillC) × 0.05 × windCut × 100/100` with windCut by `shelterKind` (barn 0.1, shelter 0.35, windbreak 0.6, none 1) plus mortality up to 0.01.
- Observation caller: `observe-views.ts:2109-2120` publishes `windChillC` and `coldDanger` to the agent.

**Assessment:** The cold index is not merely advisory — it directly changes nightly health and mortality in the same code that publishes it. This is the strongest confirmation that the prompt's "dead helper" concern does not apply.

**Fix:** none.
