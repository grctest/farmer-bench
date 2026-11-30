# worker-heat-safety-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Heat and ergonomic injury maths, the assignment gate, certified halving and real incident cash booking are live; the prior night-weather source, status PPE factor and incident under-booking items stay resolved. Four gaps remain (1 Medium, 3 Low): status heat factor uses raw dailyWeather while settlement uses regime-aware weather, no heat→owner-capability coupling, certified ergonomic mitigation is 0.75 not 0.5, and status names only buy_ppe as enabling tool.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: live temperature, fatigue, PPE and certifications reach real injury rates, incident records and cash rather than advisory readouts

## Design docs read first

`lat.md/environmental-systems.md#Worker safety` — injury factors and safety incidents. `lat.md/weather.md#Daily weather` — daily maximum temperature driving heat stress. `lat.md/weather.md#Work windows` — smoke, lightning and outdoor work restrictions. `lat.md/compliance-trade.md#Employment compliance and PPE` — PPE and certification requirements. `lat.md/community-welfare.md#Owner work capacity` — owner injury and capability consequences. `lat.md/tool-catalog.md#Machinery and labor` — the exposed safety tools. root `README.md`.

## Key source symbols (source-verified)

- safety-system.ts#heatInjuryFactor, #ergonomicInjuryRate, #safetyIncidentRate
- safety.ts#evaluateWorkSafety (:71), #certifiedRateMultiplier (:6), #recordSafetyIncident (:164)
- labor-system.ts:1053 (night regime-aware weather), :203/:225 (rates), workforce.ts#MAX_SPEND_AUTHORITY_CENTS (:58), delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE (:39)
- weather.ts#dailyWeather; tools/registry/observe.ts

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Heat Response](stage-2-heat-response.md) · 3. [Strain And Mitigation](stage-3-strain-and-mitigation.md) · 4. [Assignment Gate](stage-4-assignment-gate.md) · 5. [Outcome](stage-5-outcome.md)

## Finding count: 4 (1 Medium, 3 Low); 1 resolved since the prior audit

1. **Medium** — Status heat factor uses raw dailyWeather while settlement uses regime-aware weather.
2. **Low** — No heat→owner-capability coupling in the worker safety seam.
3. **Low** — Certified ergonomic mitigation is 0.75, not the published halving.
4. **Low** — Status names only buy_ppe as enabling tool.
- **Resolved:** F1 night weather source / F2 status PPE factor / F5 incident under-booking.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
