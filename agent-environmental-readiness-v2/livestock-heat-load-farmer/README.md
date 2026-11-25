# Audit index — livestock-heat-load farmer

**Verdict: Partially ready.** The heat physics (bands → intake → gains/milk → thermal health/mortality), shelter relief, and heat-sensitive conception are all wired into the live Night tick and reachable with real seeded weather; what is missing is a proactive heat alert with an enabling tool and any fixed-seed counterfactual proving that cooling pays.

**Lens:** rising daily tMax / heat load; shade, cooling and shelter mitigation only (cold-winter rationing, newborn protection, breeding programmes and marketing are out of scope except where heat changes them).

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Thermal band detection](stage-2-thermal-band-detection.md)
- [Stage 3 — Intake and ration response](stage-3-intake-and-ration-response.md)
- [Stage 4 — Shelter mitigation](stage-4-shelter-mitigation.md)
- [Stage 5 — Fertility](stage-5-fertility.md)
- [Stage 6 — Hazards](stage-6-hazards.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Key docs and symbols

- Design: `lat.md/livestock-systems.md` (Nutrition and growth, Welfare), `lat.md/nutrient-herd-detail.md` (Body condition and hazards), `lat.md/weather.md` (Daily weather, Climate regimes), `lat.md/environmental-systems.md` (Worker safety, Environmental readiness integration), `lat.md/tool-domains.md` + `lat.md/tool-catalog.md` (shelter tool group, schema fallbacks), `lat.md/tools.md` (Observations), `lat.md/scoring.md` (NAV).
- Source: `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`/`#thermalBandsForDay`/`#shelterThermalRelief`/`#mitigateThermalLoad`/`#heatFertilityFactor`/`#conceptionProbability`, `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd`, `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES`.

## What works

- `buildObservation` publishes `weather.tMaxC`, per-herd `thi`, `heatDanger`, `windChillC`, `coldDanger` and `nutrition.conditionScore`; `get_weather_forecast` and `get_climate` add forward and regime context (`observe.ts:1179`, `observe-views.ts:1001-1002,1347-1365`).
- Heat bands are live and reachable: fixed-seed probe (seeds 1–3, 365 days) found 27/8/32 days with tMax ≥32 °C and 7/4/3 days ≥35 °C (max 41 °C). `thermalBandsForDay` → `mitigateThermalLoad` → health/mortality settle in `livestock-tick.ts:172-204,940-961,1010-1015`.
- `heatIntakeFactor` is applied to gain and milk multipliers for tMax ≥32 °C (`livestock-husbandry.ts:387-407`), including shear relief for sheep.
- `manage_livestock action=shelter` is a real priced mutation (`registry-livestock-followups.ts:783-850`) and `shelterThermalRelief` is applied through `mitigateThermalLoad`, with a Night `THERMAL_SHELTERED` notice.
- Heat fertility is now wired on **all** conception paths: AI and natural service (`registry-livestock-husbandry.ts:377-390,470-497`) and Night timed AI (`advanced-reproduction.ts:210-220`).
- Four-phase 1460-tick clock and dual-basis scoring are intact (`lat.md/simulation#Phase clock`, `lat.md/scoring#NAV and outcomes`).

## What is broken / missing

1. No heat-specific alert with an enabling tool: `observe-alerts.ts` has only a crop flowering-heat alert; the per-herd heat state is observation-only, and the husbandry heat notice is Night-only and capped at 3 (`livestock-husbandry.ts:417`, `livestock-tick.ts:564-575`).
2. `manage_livestock` does not advertise its `shelter` action in the tool description, so an agent must guess the action string even though the schema exposes `shelterKind`.
3. No heat-load NAV counterfactual or driver: `ENVIRONMENTAL_LENSES` covers only structure/soil/compaction/standing/honey grade; `heat_dome_response` merely doubles `shockFrequencyMultiplier`. Published profitability holds only for seeds 2–3 (seed 1 is −470,673 cents).
4. Mortality/head losses never re-price `herd.valueCents`, so avoided heat deaths do not reach NAV through the livestock bucket.
